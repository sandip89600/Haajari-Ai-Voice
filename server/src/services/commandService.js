import crypto from 'node:crypto';
import mongoose from 'mongoose';
import {
  parseCommand,
  computeDashboardMetrics,
  computeWorkerSummary,
  getBusinessDateIST,
  formatINR,
} from '@haajari/shared';
import { Site, Worker, Attendance, Payment, CommandReceipt, Activity } from '../models/index.js';
import { supportsTransactions } from '../config/db.js';

// Short-lived preview token store (5 minutes TTL)
const previewStore = new Map();
const PREVIEW_TTL_MS = 5 * 60 * 1000;

function cleanupExpiredPreviews() {
  const now = Date.now();
  for (const [token, entry] of previewStore.entries()) {
    if (entry.expiresAt <= now) {
      previewStore.delete(token);
    }
  }
}

export function hashPayload(payload) {
  return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

export function createPreviewToken(command, worker) {
  cleanupExpiredPreviews();
  const previewToken = crypto.randomUUID();
  previewStore.set(previewToken, {
    command,
    worker,
    expiresAt: Date.now() + PREVIEW_TTL_MS,
  });
  return previewToken;
}

export function invalidatePreviewToken(previewToken) {
  return previewStore.delete(previewToken);
}

export function getPreviewEntry(previewToken) {
  cleanupExpiredPreviews();
  return previewStore.get(previewToken) || null;
}

/**
 * Parse a voice or manual command without mutating the database.
 */
export async function parseCommandPreview({ transcript, locale, siteId, selectedWorkerId, date }) {
  const site = await Site.findOne({ id: siteId, active: true }).lean();
  if (!site) {
    const err = new Error('Active site not found');
    err.status = 404;
    throw err;
  }

  const workers = await Worker.find({ siteId, active: true }).lean();
  const today = date || getBusinessDateIST();
  const parsed = parseCommand({
    transcript,
    locale,
    siteId,
    workers,
    today,
    selectedWorkerId,
  });

  if (parsed.status === 'query') {
    if (parsed.queryType === 'attendance_summary') {
      const attendanceRecords = await Attendance.find({ siteId, businessDate: parsed.date }).lean();
      const paymentRecords = await Payment.find({ siteId, businessDate: parsed.date }).lean();
      const metrics = computeDashboardMetrics({
        workers,
        attendanceRecords,
        paymentRecords,
        date: parsed.date,
      });
      return {
        ...parsed,
        metrics,
        answerText: `${metrics.presentCount} of ${metrics.totalWorkers} workers are present on ${parsed.date}.`,
      };
    }

    if (parsed.queryType === 'worker_records') {
      const attendanceRecords = await Attendance.find({ siteId, workerId: parsed.workerId }).lean();
      const paymentRecords = await Payment.find({ siteId, workerId: parsed.workerId })
        .sort({ createdAt: -1 })
        .lean();
      const summary = computeWorkerSummary({ attendanceRecords, paymentRecords });
      return {
        ...parsed,
        summary,
        recentPayments: paymentRecords.slice(0, 5),
        answerText: `${parsed.worker.name}: ${formatINR(summary.advancePaise)} total advances, pending balance ${formatINR(summary.pendingBalancePaise)}.`,
      };
    }
  }

  if (parsed.status === 'preview') {
    const previewToken = createPreviewToken(parsed.command, parsed.worker);
    return {
      ...parsed,
      previewToken,
      expiresInSeconds: PREVIEW_TTL_MS / 1000,
    };
  }

  return parsed;
}

/**
 * Commit a validated command preview idempotently.
 * Combined commands require MongoDB transactions on a replica set;
 * if unavailable, reject with clear setup guidance rather than partial success.
 */
export async function confirmCommand({ previewToken, requestId, overrides }) {
  const existingReceipt = await CommandReceipt.findOne({ requestId }).lean();
  const entry = getPreviewEntry(previewToken);

  if (existingReceipt) {
    if (entry && existingReceipt.payloadHash !== hashPayload(entry.command)) {
      const err = new Error('Idempotency key reused with a different command payload');
      err.status = 409;
      throw err;
    }
    return { ...existingReceipt.result, deduplicated: true };
  }

  if (!entry) {
    const err = new Error('Confirmation preview expired or was cancelled. Please try again.');
    err.status = 410;
    throw err;
  }

  const command = {
    ...entry.command,
    ...(overrides?.date ? { date: overrides.date } : {}),
    ...(overrides?.actions ? { actions: overrides.actions } : {}),
  };

  const worker = await Worker.findOne({ id: command.workerId, siteId: command.siteId, active: true }).lean();
  if (!worker) {
    const err = new Error('Worker does not belong to active site');
    err.status = 400;
    throw err;
  }

  const isCombined = command.actions.length > 1;
  const canUseTxn = await supportsTransactions();

  if (isCombined && !canUseTxn) {
    const err = new Error(
      'Combined attendance + advance writes require a MongoDB replica set for atomic transactions. Configure a replica set or use Local Demo Mode.'
    );
    err.status = 503;
    throw err;
  }

  const payloadHash = hashPayload(command);
  const nowIso = new Date().toISOString();

  const executeWrite = async (session = null) => {
    const opts = session ? { session } : {};
    const savedAttendance = [];
    const savedPayments = [];

    for (const action of command.actions) {
      if (action.type === 'attendance') {
        const doc = await Attendance.findOneAndUpdate(
          { siteId: command.siteId, workerId: worker.id, businessDate: command.date },
          {
            $set: {
              status: action.status,
              wageRatePaise: worker.dailyWagePaise,
              source: command.source || 'voice',
            },
            $setOnInsert: {
              id: `att-${crypto.randomUUID().slice(0, 8)}`,
            },
          },
          { upsert: true, new: true, ...opts }
        ).lean();
        savedAttendance.push(doc);

        await Activity.create(
          [
            {
              id: `act-${crypto.randomUUID().slice(0, 8)}`,
              siteId: command.siteId,
              workerId: worker.id,
              action: `Attendance marked (${action.status})`,
              status: action.status,
              source: command.source || 'voice',
              timestamp: nowIso,
              recordId: doc.id,
            },
          ],
          opts
        );
      } else if (action.type === 'advance' || action.type === 'wage_payment') {
        const payId = `HAJ-TX-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
        const [doc] = await Payment.create(
          [
            {
              id: payId,
              siteId: command.siteId,
              workerId: worker.id,
              businessDate: command.date,
              type: action.type,
              amountPaise: action.amountPaise,
              source: command.source || 'voice',
              notes:
                action.type === 'advance'
                  ? 'Advance recorded via confirmation'
                  : 'Wage payment recorded via confirmation',
              requestId,
            },
          ],
          opts
        );
        savedPayments.push(doc.toObject());

        await Activity.create(
          [
            {
              id: `act-${crypto.randomUUID().slice(0, 8)}`,
              siteId: command.siteId,
              workerId: worker.id,
              action: `${formatINR(action.amountPaise)} ${action.type === 'advance' ? 'advance' : 'wage payment'} recorded`,
              amountPaise: action.amountPaise,
              source: command.source || 'voice',
              timestamp: nowIso,
              recordId: payId,
            },
          ],
          opts
        );
      }
    }

    const result = {
      requestId,
      worker: {
        id: worker.id,
        name: worker.name,
        profession: worker.profession,
        dailyWagePaise: worker.dailyWagePaise,
      },
      siteId: command.siteId,
      businessDate: command.date,
      attendance: savedAttendance,
      payments: savedPayments,
      committedAt: nowIso,
    };

    await CommandReceipt.create(
      [
        {
          requestId,
          workspaceId: command.siteId,
          payloadHash,
          result,
        },
      ],
      opts
    );

    return result;
  };

  let result;
  if (canUseTxn) {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        result = await executeWrite(session);
      });
    } finally {
      await session.endSession();
    }
  } else {
    result = await executeWrite(null);
  }

  invalidatePreviewToken(previewToken);
  return result;
}
