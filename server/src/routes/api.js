import express from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import {
  computeDashboardMetrics,
  computeWorkerSummary,
  computePaymentsOverview,
  getBusinessDateIST,
} from '@haajari/shared';
import { getDbStatus } from '../config/db.js';
import { Site, Worker, Attendance, Payment, Activity } from '../models/index.js';
import { validateBody } from '../middleware/validate.js';
import {
  parseCommandPreview,
  confirmCommand,
  invalidatePreviewToken,
  createPreviewToken,
} from '../services/commandService.js';

const router = express.Router();

// Schemas
const createWorkerSchema = z.object({
  siteId: z.string().min(1).max(64),
  name: z.string().min(2).max(100),
  profession: z.string().min(2).max(60),
  dailyWagePaise: z.number().int().min(100).max(10000000),
  aliases: z.array(z.string().max(100)).optional(),
});

const updateWorkerSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  profession: z.string().min(2).max(60).optional(),
  dailyWagePaise: z.number().int().min(100).max(10000000).optional(),
  aliases: z.array(z.string().max(100)).optional(),
  active: z.boolean().optional(),
});

const parseCommandSchema = z.object({
  transcript: z.string().min(1).max(500),
  locale: z.enum(['en-IN', 'hi-IN', 'mr-IN']).default('hi-IN'),
  siteId: z.string().min(1).max(64),
  selectedWorkerId: z.string().max(64).optional().nullable(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

const actionSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('attendance'),
    status: z.enum(['present', 'absent', 'half_day']),
  }),
  z.object({
    type: z.enum(['advance', 'wage_payment']),
    amountPaise: z.number().int().positive().max(100000000),
  }),
]);

const confirmCommandSchema = z.object({
  previewToken: z.string().min(1),
  requestId: z.string().uuid(),
  overrides: z
    .object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      actions: z.array(actionSchema).min(1).max(2).optional(),
    })
    .optional(),
});

const cancelCommandSchema = z.object({
  previewToken: z.string().min(1),
});

const manualPreviewSchema = z.object({
  siteId: z.string().min(1).max(64),
  workerId: z.string().min(1).max(64),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  actions: z.array(actionSchema).min(1).max(2),
});

// GET /health
router.get('/health', (req, res) => {
  const dbStatus = getDbStatus();
  res.json({
    data: {
      ok: dbStatus === 'connected',
      service: 'haajari-voice-ai-api',
      dbStatus,
      timestamp: new Date().toISOString(),
    },
    error: null,
  });
});

// GET /sites
router.get('/sites', async (req, res, next) => {
  try {
    const sites = await Site.find({ active: true }).sort({ name: 1 }).lean();
    res.json({ data: sites, error: null });
  } catch (err) {
    next(err);
  }
});

// GET /workers
router.get('/workers', async (req, res, next) => {
  try {
    const { siteId, search = '' } = req.query;
    const filter = { active: true };
    if (siteId) filter.siteId = String(siteId);

    let workers = await Worker.find(filter).sort({ id: 1 }).lean();
    const q = String(search).trim().toLowerCase();
    if (q) {
      workers = workers.filter(
        (w) =>
          w.name.toLowerCase().includes(q) ||
          w.id.toLowerCase().includes(q) ||
          w.profession.toLowerCase().includes(q)
      );
    }
    res.json({ data: workers, error: null });
  } catch (err) {
    next(err);
  }
});

// POST /workers
router.post('/workers', validateBody(createWorkerSchema), async (req, res, next) => {
  try {
    const { siteId, name, profession, dailyWagePaise, aliases = [] } = req.validatedBody;
    const site = await Site.findOne({ id: siteId, active: true }).lean();
    if (!site) {
      return res.status(404).json({ data: null, error: { message: 'Site not found' } });
    }
    const id = `HM-W-${crypto.randomInt(100, 999)}`;
    const defaultAliases = [name.toLowerCase(), name.split(' ')[0].toLowerCase()];
    const worker = await Worker.create({
      id,
      siteId,
      name,
      profession,
      dailyWagePaise,
      aliases: Array.from(new Set([...defaultAliases, ...aliases.map((a) => a.toLowerCase())])),
      active: true,
    });
    res.status(201).json({ data: worker.toObject(), error: null });
  } catch (err) {
    next(err);
  }
});

// PATCH /workers/:id
router.patch('/workers/:id', validateBody(updateWorkerSchema), async (req, res, next) => {
  try {
    const updated = await Worker.findOneAndUpdate(
      { id: req.params.id },
      { $set: req.validatedBody },
      { new: true }
    ).lean();
    if (!updated) {
      return res.status(404).json({ data: null, error: { message: 'Worker not found' } });
    }
    res.json({ data: updated, error: null });
  } catch (err) {
    next(err);
  }
});

// GET /workers/:id/summary
router.get('/workers/:id/summary', async (req, res, next) => {
  try {
    const worker = await Worker.findOne({ id: req.params.id }).lean();
    if (!worker) {
      return res.status(404).json({ data: null, error: { message: 'Worker not found' } });
    }
    const [attendanceRecords, paymentRecords] = await Promise.all([
      Attendance.find({ siteId: worker.siteId, workerId: worker.id }).sort({ businessDate: -1 }).lean(),
      Payment.find({ siteId: worker.siteId, workerId: worker.id }).sort({ createdAt: -1 }).lean(),
    ]);
    const summary = computeWorkerSummary({ attendanceRecords, paymentRecords });
    res.json({
      data: {
        worker,
        summary,
        attendanceRecords,
        paymentRecords,
      },
      error: null,
    });
  } catch (err) {
    next(err);
  }
});

// GET /dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    const siteId = String(req.query.siteId || 'site-skh');
    const date = String(req.query.date || getBusinessDateIST());

    const [workers, attendanceRecords, paymentRecords, activities] = await Promise.all([
      Worker.find({ siteId, active: true }).lean(),
      Attendance.find({ siteId, businessDate: date }).lean(),
      Payment.find({ siteId, businessDate: date }).lean(),
      Activity.find({ siteId }).sort({ timestamp: -1 }).limit(10).lean(),
    ]);

    const metrics = computeDashboardMetrics({ workers, attendanceRecords, paymentRecords, date });
    const workerMap = new Map(workers.map((w) => [w.id, w]));
    const enrichedActivities = activities.map((act) => ({
      ...act,
      workerName: workerMap.get(act.workerId)?.name || act.workerId,
      workerProfession: workerMap.get(act.workerId)?.profession || '',
    }));

    res.json({
      data: {
        siteId,
        date,
        metrics,
        recentActivity: enrichedActivities,
      },
      error: null,
    });
  } catch (err) {
    next(err);
  }
});

// GET /attendance
router.get('/attendance', async (req, res, next) => {
  try {
    const siteId = String(req.query.siteId || 'site-skh');
    const date = String(req.query.date || getBusinessDateIST());
    const statusFilter = req.query.status ? String(req.query.status) : null;

    const [workers, attendanceRecords] = await Promise.all([
      Worker.find({ siteId, active: true }).sort({ id: 1 }).lean(),
      Attendance.find({ siteId, businessDate: date }).lean(),
    ]);

    const attByWorker = new Map(attendanceRecords.map((a) => [a.workerId, a]));
    let rows = workers.map((w) => {
      const rec = attByWorker.get(w.id);
      return {
        workerId: w.id,
        workerName: w.name,
        profession: w.profession,
        dailyWagePaise: w.dailyWagePaise,
        businessDate: date,
        status: rec?.status || 'unmarked',
        source: rec?.source || null,
        updatedAt: rec?.updatedAt || null,
        recordId: rec?.id || null,
      };
    });

    if (statusFilter && statusFilter !== 'all') {
      rows = rows.filter((r) => r.status === statusFilter);
    }

    res.json({ data: { siteId, date, records: rows }, error: null });
  } catch (err) {
    next(err);
  }
});

// GET /payments
router.get('/payments', async (req, res, next) => {
  try {
    const siteId = String(req.query.siteId || 'site-skh');
    const typeFilter = req.query.type ? String(req.query.type) : null;
    const workerId = req.query.workerId ? String(req.query.workerId) : null;

    const payFilter = { siteId };
    if (typeFilter && typeFilter !== 'all') payFilter.type = typeFilter;
    if (workerId) payFilter.workerId = workerId;

    const [workers, allAttendance, allPayments, filteredPayments] = await Promise.all([
      Worker.find({ siteId, active: true }).lean(),
      Attendance.find({ siteId }).lean(),
      Payment.find({ siteId }).lean(),
      Payment.find(payFilter).sort({ createdAt: -1 }).lean(),
    ]);

    const workerMap = new Map(workers.map((w) => [w.id, w]));
    const overview = computePaymentsOverview({
      attendanceRecords: allAttendance,
      paymentRecords: allPayments,
    });

    const transactions = filteredPayments.map((p) => ({
      ...p,
      workerName: workerMap.get(p.workerId)?.name || p.workerId,
      workerProfession: workerMap.get(p.workerId)?.profession || '',
    }));

    res.json({ data: { siteId, overview, transactions }, error: null });
  } catch (err) {
    next(err);
  }
});

// POST /commands/parse
router.post('/commands/parse', validateBody(parseCommandSchema), async (req, res, next) => {
  try {
    const result = await parseCommandPreview(req.validatedBody);
    res.json({ data: result, error: null });
  } catch (err) {
    next(err);
  }
});

// POST /commands/manual-preview (manual edits use the exact same preview/confirm flow)
router.post('/commands/manual-preview', validateBody(manualPreviewSchema), async (req, res, next) => {
  try {
    const { siteId, workerId, date, actions } = req.validatedBody;
    const worker = await Worker.findOne({ id: workerId, siteId, active: true }).lean();
    if (!worker) {
      return res.status(404).json({ data: null, error: { message: 'Worker not found in site' } });
    }
    const command = { siteId, workerId, date, actions, source: 'manual', locale: 'en-IN' };
    const previewToken = createPreviewToken(command, worker);
    res.json({
      data: {
        status: 'preview',
        command,
        worker: {
          id: worker.id,
          name: worker.name,
          profession: worker.profession,
          dailyWagePaise: worker.dailyWagePaise,
        },
        previewToken,
        transcript: `Manual update for ${worker.name}`,
      },
      error: null,
    });
  } catch (err) {
    next(err);
  }
});

// POST /commands/confirm
router.post('/commands/confirm', validateBody(confirmCommandSchema), async (req, res, next) => {
  try {
    const result = await confirmCommand(req.validatedBody);
    res.json({ data: result, error: null });
  } catch (err) {
    next(err);
  }
});

// POST /commands/cancel
router.post('/commands/cancel', validateBody(cancelCommandSchema), (req, res) => {
  invalidatePreviewToken(req.validatedBody.previewToken);
  res.json({ data: { cancelled: true }, error: null });
});

export default router;
