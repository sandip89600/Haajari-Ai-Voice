import {
  createSeedData,
  parseCommand,
  computeDashboardMetrics,
  computeWorkerSummary,
  computePaymentsOverview,
  getBusinessDateIST,
  formatINR,
} from '@haajari/shared';

const STORAGE_KEY = 'haajari_local_db_v1';
const previewMap = new Map();

function loadDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.sites) && Array.isArray(parsed.workers)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted storage and re-seed
  }
  const seeded = {
    ...createSeedData(getBusinessDateIST()),
    receipts: {},
  };
  saveDb(seeded);
  return seeded;
}

function saveDb(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export const localRepository = {
  resetDemo() {
    const seeded = {
      ...createSeedData(getBusinessDateIST()),
      receipts: {},
    };
    saveDb(seeded);
    return seeded;
  },

  async getSites() {
    const db = loadDb();
    return db.sites.filter((s) => s.active !== false);
  },

  async getWorkers(siteId, search = '') {
    const db = loadDb();
    let list = db.workers.filter((w) => w.active !== false && (!siteId || w.siteId === siteId));
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (w) =>
          w.name.toLowerCase().includes(q) ||
          w.id.toLowerCase().includes(q) ||
          w.profession.toLowerCase().includes(q)
      );
    }
    return list;
  },

  async createWorker({ siteId, name, profession, dailyWagePaise }) {
    const db = loadDb();
    const id = `HM-W-${String(Math.floor(100 + Math.random() * 900))}`;
    const worker = {
      id,
      siteId,
      name: name.trim(),
      aliases: [name.trim().toLowerCase(), name.trim().split(' ')[0].toLowerCase()],
      profession: profession.trim(),
      dailyWagePaise: Number(dailyWagePaise),
      active: true,
      createdAt: new Date().toISOString(),
    };
    db.workers.push(worker);
    saveDb(db);
    return worker;
  },

  async updateWorker(id, updates) {
    const db = loadDb();
    const idx = db.workers.findIndex((w) => w.id === id);
    if (idx === -1) throw new Error('Worker not found');
    db.workers[idx] = { ...db.workers[idx], ...updates };
    saveDb(db);
    return db.workers[idx];
  },

  async getWorkerSummary(id) {
    const db = loadDb();
    const worker = db.workers.find((w) => w.id === id);
    if (!worker) throw new Error('Worker not found');
    const attendanceRecords = db.attendance
      .filter((a) => a.siteId === worker.siteId && a.workerId === worker.id)
      .sort((a, b) => b.businessDate.localeCompare(a.businessDate));
    const paymentRecords = db.payments
      .filter((p) => p.siteId === worker.siteId && p.workerId === worker.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const summary = computeWorkerSummary({ attendanceRecords, paymentRecords });
    return { worker, summary, attendanceRecords, paymentRecords };
  },

  async getDashboard(siteId, date = getBusinessDateIST()) {
    const db = loadDb();
    const workers = db.workers.filter((w) => w.siteId === siteId && w.active !== false);
    const attendanceRecords = db.attendance.filter((a) => a.siteId === siteId && a.businessDate === date);
    const paymentRecords = db.payments.filter((p) => p.siteId === siteId && p.businessDate === date);
    const metrics = computeDashboardMetrics({ workers, attendanceRecords, paymentRecords, date });

    const workerMap = new Map(workers.map((w) => [w.id, w]));
    const recentActivity = db.activities
      .filter((a) => a.siteId === siteId)
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 10)
      .map((act) => ({
        ...act,
        workerName: workerMap.get(act.workerId)?.name || act.workerId,
        workerProfession: workerMap.get(act.workerId)?.profession || '',
      }));

    return { siteId, date, metrics, recentActivity };
  },

  async getAttendance(siteId, date = getBusinessDateIST(), statusFilter = 'all') {
    const db = loadDb();
    const workers = db.workers.filter((w) => w.siteId === siteId && w.active !== false);
    const dayAttendance = db.attendance.filter((a) => a.siteId === siteId && a.businessDate === date);
    const attByWorker = new Map(dayAttendance.map((a) => [a.workerId, a]));

    let records = workers.map((w) => {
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
      records = records.filter((r) => r.status === statusFilter);
    }
    return { siteId, date, records };
  },

  async getPayments(siteId, typeFilter = 'all', workerId = null) {
    const db = loadDb();
    const workers = db.workers.filter((w) => w.siteId === siteId && w.active !== false);
    const allAttendance = db.attendance.filter((a) => a.siteId === siteId);
    const allPayments = db.payments.filter((p) => p.siteId === siteId);
    const overview = computePaymentsOverview({
      attendanceRecords: allAttendance,
      paymentRecords: allPayments,
    });

    let filtered = allPayments;
    if (typeFilter && typeFilter !== 'all') {
      filtered = filtered.filter((p) => p.type === typeFilter);
    }
    if (workerId) {
      filtered = filtered.filter((p) => p.workerId === workerId);
    }

    const workerMap = new Map(workers.map((w) => [w.id, w]));
    const transactions = [...filtered]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((p) => ({
        ...p,
        workerName: workerMap.get(p.workerId)?.name || p.workerId,
        workerProfession: workerMap.get(p.workerId)?.profession || '',
      }));

    return { siteId, overview, transactions };
  },

  async parseCommand({ transcript, locale, siteId, selectedWorkerId, date }) {
    const db = loadDb();
    const workers = db.workers.filter((w) => w.siteId === siteId && w.active !== false);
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
        const attendanceRecords = db.attendance.filter((a) => a.siteId === siteId && a.businessDate === parsed.date);
        const paymentRecords = db.payments.filter((p) => p.siteId === siteId && p.businessDate === parsed.date);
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
        const attendanceRecords = db.attendance.filter((a) => a.siteId === siteId && a.workerId === parsed.workerId);
        const paymentRecords = db.payments
          .filter((p) => p.siteId === siteId && p.workerId === parsed.workerId)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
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
      const previewToken = crypto.randomUUID();
      previewMap.set(previewToken, { command: parsed.command, worker: parsed.worker });
      return { ...parsed, previewToken };
    }

    return parsed;
  },

  async createManualPreview({ siteId, workerId, date, actions }) {
    const db = loadDb();
    const worker = db.workers.find((w) => w.id === workerId && w.siteId === siteId && w.active !== false);
    if (!worker) throw new Error('Worker not found');
    const command = { siteId, workerId, date, actions, source: 'manual', locale: 'en-IN' };
    const previewToken = crypto.randomUUID();
    previewMap.set(previewToken, { command, worker });
    return {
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
    };
  },

  async confirmCommand({ previewToken, requestId, overrides }) {
    const db = loadDb();
    if (db.receipts[requestId]) {
      return { ...db.receipts[requestId], deduplicated: true };
    }

    const entry = previewMap.get(previewToken);
    if (!entry) {
      throw new Error('Confirmation preview expired or was cancelled.');
    }

    const command = {
      ...entry.command,
      ...(overrides?.date ? { date: overrides.date } : {}),
      ...(overrides?.actions ? { actions: overrides.actions } : {}),
    };

    const worker = db.workers.find((w) => w.id === command.workerId && w.siteId === command.siteId);
    if (!worker) throw new Error('Worker not found');

    const nowIso = new Date().toISOString();
    const savedAttendance = [];
    const savedPayments = [];

    for (const action of command.actions) {
      if (action.type === 'attendance') {
        const existingIdx = db.attendance.findIndex(
          (a) => a.siteId === command.siteId && a.workerId === worker.id && a.businessDate === command.date
        );
        let rec;
        if (existingIdx >= 0) {
          rec = {
            ...db.attendance[existingIdx],
            status: action.status,
            wageRatePaise: worker.dailyWagePaise,
            source: command.source || 'voice',
            updatedAt: nowIso,
          };
          db.attendance[existingIdx] = rec;
        } else {
          rec = {
            id: `att-${crypto.randomUUID().slice(0, 8)}`,
            siteId: command.siteId,
            workerId: worker.id,
            businessDate: command.date,
            status: action.status,
            wageRatePaise: worker.dailyWagePaise,
            source: command.source || 'voice',
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          db.attendance.push(rec);
        }
        savedAttendance.push(rec);
        db.activities.push({
          id: `act-${crypto.randomUUID().slice(0, 8)}`,
          siteId: command.siteId,
          workerId: worker.id,
          action: `Attendance marked (${action.status})`,
          status: action.status,
          source: command.source || 'voice',
          timestamp: nowIso,
          recordId: rec.id,
        });
      } else if (action.type === 'advance' || action.type === 'wage_payment') {
        const payId = `HAJ-TX-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
        const pay = {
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
          createdAt: nowIso,
        };
        db.payments.push(pay);
        savedPayments.push(pay);
        db.activities.push({
          id: `act-${crypto.randomUUID().slice(0, 8)}`,
          siteId: command.siteId,
          workerId: worker.id,
          action: `${formatINR(action.amountPaise)} ${action.type === 'advance' ? 'advance' : 'wage payment'} recorded`,
          amountPaise: action.amountPaise,
          source: command.source || 'voice',
          timestamp: nowIso,
          recordId: payId,
        });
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

    db.receipts[requestId] = result;
    saveDb(db);
    previewMap.delete(previewToken);
    return result;
  },

  async cancelCommand({ previewToken }) {
    previewMap.delete(previewToken);
    return { cancelled: true };
  },
};
