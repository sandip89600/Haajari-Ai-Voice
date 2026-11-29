import express from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import {
  computeDashboardMetrics,
  computeWorkerSummary,
  computePaymentsOverview,
  computeMonthlyTotals,
  getDaysInMonth,
  normalizeAttendanceStatus,
  getBusinessDateIST,
} from '@haajari/shared';
import { getDbStatus } from '../config/db.js';
import { Company, Site, Worker, Attendance, Payment, Activity, User } from '../models/index.js';
import { validateBody } from '../middleware/validate.js';
import {
  assertSiteAccess,
  requireActiveAccess,
  requireAuth,
  requirePermission,
  requireRole,
  sanitizeUser,
} from '../middleware/auth.js';
import {
  parseCommandPreview,
  confirmCommand,
  invalidatePreviewToken,
  createPreviewToken,
} from '../services/commandService.js';

const router = express.Router();

// Schemas
const createSiteSchema = z.object({
  name: z.string().trim().min(2).max(120),
  location: z.string().trim().max(120).optional().default(''),
});

const updateCompanySchema = z.object({
  name: z.string().trim().min(2).max(120),
});

const authorizeSupervisorSchema = z.object({
  email: z.string().trim().email().optional(),
  userId: z.string().min(1).optional(),
  assignedSiteIds: z.array(z.string()).default([]),
  permissions: z
    .object({
      canMarkAttendance: z.boolean().default(true),
      canManageWorkers: z.boolean().default(false),
      canViewReports: z.boolean().default(true),
      canRecordPayments: z.boolean().default(false),
    })
    .optional(),
});

const updateSupervisorSchema = z.object({
  status: z.enum(['active', 'pending', 'suspended']).optional(),
  assignedSiteIds: z.array(z.string()).optional(),
  permissions: z
    .object({
      canMarkAttendance: z.boolean(),
      canManageWorkers: z.boolean(),
      canViewReports: z.boolean(),
      canRecordPayments: z.boolean(),
    })
    .optional(),
});

const createWorkerSchema = z.object({
  siteId: z.string().min(1).max(64),
  name: z.string().trim().min(2).max(100),
  profession: z.string().trim().min(2).max(60),
  dailyWagePaise: z.number().int().min(100).max(10000000),
  aliases: z.array(z.string().max(100)).optional(),
});

const updateWorkerSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  profession: z.string().trim().min(2).max(60).optional(),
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
    status: z.enum(['present', 'absent', 'half_day', 'overtime']),
  }),
  z.object({
    type: z.enum(['advance', 'wage_payment']),
    amountPaise: z.number().int().positive().max(100000000),
  }),
]);

const upsertAttendanceCellSchema = z.object({
  siteId: z.string().min(1).max(64),
  workerId: z.string().min(1).max(64),
  businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(['P', 'A', 'HF', 'OT', 'present', 'absent', 'half_day', 'overtime']),
});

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

// Public GET /health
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

// All routes below require authenticated, active, company-linked user
router.use(requireAuth, requireActiveAccess);

// PATCH /company (Contractor only)
router.patch('/company', requireRole('contractor'), validateBody(updateCompanySchema), async (req, res, next) => {
  try {
    const updated = await Company.findOneAndUpdate(
      { id: req.user.companyId },
      { $set: { name: req.validatedBody.name } },
      { new: true }
    ).lean();
    res.json({ data: updated, error: null });
  } catch (err) {
    next(err);
  }
});

// GET /sites
router.get('/sites', async (req, res, next) => {
  try {
    const filter = { companyId: req.user.companyId, active: true };
    if (req.user.role === 'supervisor') {
      filter.id = { $in: req.user.assignedSiteIds || [] };
    }
    const sites = await Site.find(filter).sort({ name: 1 }).lean();
    res.json({ data: sites, error: null });
  } catch (err) {
    next(err);
  }
});

// POST /sites (Contractor only)
router.post('/sites', requireRole('contractor'), validateBody(createSiteSchema), async (req, res, next) => {
  try {
    const { name, location } = req.validatedBody;
    const site = await Site.create({
      id: `site-${crypto.randomUUID().slice(0, 8)}`,
      companyId: req.user.companyId,
      name,
      location,
      active: true,
    });
    res.status(201).json({ data: site.toObject(), error: null });
  } catch (err) {
    next(err);
  }
});

// GET /supervisors (Contractor only)
router.get('/supervisors', requireRole('contractor'), async (req, res, next) => {
  try {
    const companyName = req.company?.name || '';
    const [companySupervisors, pendingMatches] = await Promise.all([
      User.find({ companyId: req.user.companyId, role: 'supervisor' }).sort({ createdAt: -1 }).lean(),
      User.find({
        role: 'supervisor',
        status: 'pending',
        companyId: null,
        requestedCompanyName: new RegExp(`^${companyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    res.json({
      data: {
        assigned: companySupervisors.map((u) => sanitizeUser(u, req.company)),
        pendingRequests: pendingMatches.map((u) => sanitizeUser(u, req.company)),
      },
      error: null,
    });
  } catch (err) {
    next(err);
  }
});

// POST /supervisors/authorize (Contractor only)
router.post('/supervisors/authorize', requireRole('contractor'), validateBody(authorizeSupervisorSchema), async (req, res, next) => {
  try {
    const { email, userId, assignedSiteIds, permissions } = req.validatedBody;
    if (!email && !userId) {
      return res.status(400).json({ data: null, error: { message: 'Provide supervisor email or userId' } });
    }

    const query = userId ? { id: userId, role: 'supervisor' } : { email: email.toLowerCase(), role: 'supervisor' };
    const sup = await User.findOne(query).lean();
    if (!sup) {
      return res.status(404).json({ data: null, error: { message: 'Supervisor account not found' } });
    }
    if (sup.companyId && sup.companyId !== req.user.companyId) {
      return res.status(403).json({
        data: null,
        error: { message: 'Supervisor already belongs to another company' },
      });
    }

    // Verify all assignedSiteIds belong to this company
    const companySites = await Site.find({
      companyId: req.user.companyId,
      id: { $in: assignedSiteIds },
      active: true,
    }).lean();
    const validSiteIds = companySites.map((s) => s.id);

    const updated = await User.findOneAndUpdate(
      { id: sup.id },
      {
        $set: {
          companyId: req.user.companyId,
          status: 'active',
          assignedSiteIds: validSiteIds,
          ...(permissions ? { permissions } : {}),
        },
      },
      { new: true }
    ).lean();

    res.json({ data: sanitizeUser(updated, req.company), error: null });
  } catch (err) {
    next(err);
  }
});

// PATCH /supervisors/:id (Contractor only)
router.patch('/supervisors/:id', requireRole('contractor'), validateBody(updateSupervisorSchema), async (req, res, next) => {
  try {
    const sup = await User.findOne({
      id: req.params.id,
      companyId: req.user.companyId,
      role: 'supervisor',
    }).lean();
    if (!sup) {
      return res.status(404).json({ data: null, error: { message: 'Supervisor not found in your company' } });
    }

    const updates = {};
    if (req.validatedBody.status) updates.status = req.validatedBody.status;
    if (req.validatedBody.permissions) updates.permissions = req.validatedBody.permissions;
    if (req.validatedBody.assignedSiteIds) {
      const validSites = await Site.find({
        companyId: req.user.companyId,
        id: { $in: req.validatedBody.assignedSiteIds },
        active: true,
      }).lean();
      updates.assignedSiteIds = validSites.map((s) => s.id);
    }

    const updated = await User.findOneAndUpdate({ id: sup.id }, { $set: updates }, { new: true }).lean();
    res.json({ data: sanitizeUser(updated, req.company), error: null });
  } catch (err) {
    next(err);
  }
});

// GET /dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    const siteId = req.query.siteId ? String(req.query.siteId) : null;
    const date = String(req.query.date || getBusinessDateIST());

    const siteFilter = { companyId: req.user.companyId, active: true };
    if (req.user.role === 'supervisor') {
      siteFilter.id = { $in: req.user.assignedSiteIds || [] };
    }
    const [accessibleSites, totalSupervisors] = await Promise.all([
      Site.find(siteFilter).lean(),
      req.user.role === 'contractor'
        ? User.countDocuments({ companyId: req.user.companyId, role: 'supervisor', status: 'active' })
        : Promise.resolve(0),
    ]);

    if (!siteId || accessibleSites.length === 0) {
      return res.json({
        data: {
          siteId: null,
          date,
          totalSites: accessibleSites.length,
          totalSupervisors,
          metrics: {
            totalWorkers: 0,
            presentCount: 0,
            absentCount: 0,
            halfDayCount: 0,
            notMarkedCount: 0,
            loggedWorkersCount: 0,
            todayWagesPaise: 0,
            todayAdvancesPaise: 0,
            todayWagePaymentsPaise: 0,
          },
          recentActivity: [],
        },
        error: null,
      });
    }

    await assertSiteAccess(req.user, siteId);

    const [workers, attendanceRecords, paymentRecords, activities] = await Promise.all([
      Worker.find({ companyId: req.user.companyId, siteId, active: true }).lean(),
      Attendance.find({ companyId: req.user.companyId, siteId, businessDate: date }).lean(),
      Payment.find({ companyId: req.user.companyId, siteId, businessDate: date }).lean(),
      Activity.find({ companyId: req.user.companyId, siteId }).sort({ timestamp: -1 }).limit(10).lean(),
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
        totalSites: accessibleSites.length,
        totalSupervisors,
        metrics,
        recentActivity: enrichedActivities,
      },
      error: null,
    });
  } catch (err) {
    next(err);
  }
});

// GET /workers
router.get('/workers', async (req, res, next) => {
  try {
    const siteId = req.query.siteId ? String(req.query.siteId) : null;
    const search = String(req.query.search || '').trim().toLowerCase();

    if (!siteId) {
      return res.json({ data: [], error: null });
    }
    await assertSiteAccess(req.user, siteId);

    let workers = await Worker.find({
      companyId: req.user.companyId,
      siteId,
      active: true,
    })
      .sort({ createdAt: -1 })
      .lean();

    if (search) {
      workers = workers.filter(
        (w) =>
          w.name.toLowerCase().includes(search) ||
          w.id.toLowerCase().includes(search) ||
          w.profession.toLowerCase().includes(search)
      );
    }
    res.json({ data: workers, error: null });
  } catch (err) {
    next(err);
  }
});

// POST /workers
router.post('/workers', requirePermission('canManageWorkers'), validateBody(createWorkerSchema), async (req, res, next) => {
  try {
    const { siteId, name, profession, dailyWagePaise, aliases = [] } = req.validatedBody;
    await assertSiteAccess(req.user, siteId);

    const id = `HM-W-${crypto.randomInt(1000, 9999)}`;
    const defaultAliases = [name.toLowerCase(), name.split(' ')[0].toLowerCase()];
    const worker = await Worker.create({
      id,
      companyId: req.user.companyId,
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
router.patch('/workers/:id', requirePermission('canManageWorkers'), validateBody(updateWorkerSchema), async (req, res, next) => {
  try {
    const existing = await Worker.findOne({ id: req.params.id, companyId: req.user.companyId }).lean();
    if (!existing) {
      return res.status(404).json({ data: null, error: { message: 'Worker not found' } });
    }
    await assertSiteAccess(req.user, existing.siteId);

    const updated = await Worker.findOneAndUpdate(
      { id: existing.id, companyId: req.user.companyId },
      { $set: req.validatedBody },
      { new: true }
    ).lean();
    res.json({ data: updated, error: null });
  } catch (err) {
    next(err);
  }
});

// GET /workers/:id/summary
router.get('/workers/:id/summary', async (req, res, next) => {
  try {
    const worker = await Worker.findOne({ id: req.params.id, companyId: req.user.companyId }).lean();
    if (!worker) {
      return res.status(404).json({ data: null, error: { message: 'Worker not found' } });
    }
    await assertSiteAccess(req.user, worker.siteId);

    const [attendanceRecords, paymentRecords] = await Promise.all([
      Attendance.find({ companyId: req.user.companyId, siteId: worker.siteId, workerId: worker.id })
        .sort({ businessDate: -1 })
        .lean(),
      Payment.find({ companyId: req.user.companyId, siteId: worker.siteId, workerId: worker.id })
        .sort({ createdAt: -1 })
        .lean(),
    ]);
    const summary = computeWorkerSummary({ attendanceRecords, paymentRecords });
    res.json({ data: { worker, summary, attendanceRecords, paymentRecords }, error: null });
  } catch (err) {
    next(err);
  }
});

// GET /attendance
router.get('/attendance', async (req, res, next) => {
  try {
    const siteId = req.query.siteId ? String(req.query.siteId) : null;
    const date = String(req.query.date || getBusinessDateIST());
    const statusFilter = req.query.status ? String(req.query.status) : null;

    if (!siteId) {
      return res.json({ data: { siteId: null, date, records: [] }, error: null });
    }
    await assertSiteAccess(req.user, siteId);

    const [workers, attendanceRecords] = await Promise.all([
      Worker.find({ companyId: req.user.companyId, siteId, active: true }).sort({ id: 1 }).lean(),
      Attendance.find({ companyId: req.user.companyId, siteId, businessDate: date }).lean(),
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

// GET /attendance/monthly
router.get('/attendance/monthly', async (req, res, next) => {
  try {
    const siteId = req.query.siteId ? String(req.query.siteId) : null;
    const todayIST = getBusinessDateIST();
    const [defaultYear, defaultMonth] = todayIST.split('-').map(Number);
    const year = Number(req.query.year || defaultYear);
    const month = Number(req.query.month || defaultMonth);

    if (!Number.isInteger(year) || year < 2000 || year > 2100 || !Number.isInteger(month) || month < 1 || month > 12) {
      return res.status(400).json({ data: null, error: { message: 'Invalid year or month' } });
    }

    const daysInMonth = getDaysInMonth(year, month);
    const mm = String(month).padStart(2, '0');
    const startDate = `${year}-${mm}-01`;
    const endDate = `${year}-${mm}-${String(daysInMonth).padStart(2, '0')}`;

    if (!siteId) {
      return res.json({
        data: {
          siteId: null,
          year,
          month,
          daysInMonth,
          todayIST,
          workers: [],
          records: [],
          totals: { totalWorkers: 0, totalP: 0, totalA: 0, totalHF: 0, totalOT: 0 },
        },
        error: null,
      });
    }

    await assertSiteAccess(req.user, siteId);

    const [workers, records] = await Promise.all([
      Worker.find({ companyId: req.user.companyId, siteId, active: true }).sort({ id: 1 }).lean(),
      Attendance.find({
        companyId: req.user.companyId,
        siteId,
        businessDate: { $gte: startDate, $lte: endDate },
      }).lean(),
    ]);

    const { totals } = computeMonthlyTotals(workers, records);

    res.json({
      data: {
        siteId,
        year,
        month,
        daysInMonth,
        todayIST,
        workers,
        records,
        totals,
      },
      error: null,
    });
  } catch (err) {
    next(err);
  }
});

// PUT /attendance/cell
router.put(
  '/attendance/cell',
  requirePermission('canMarkAttendance'),
  validateBody(upsertAttendanceCellSchema),
  async (req, res, next) => {
    try {
      const { siteId, workerId, businessDate, status: rawStatus } = req.validatedBody;
      const normalizedStatus = normalizeAttendanceStatus(rawStatus);
      if (!normalizedStatus) {
        return res.status(400).json({ data: null, error: { message: 'Invalid attendance status' } });
      }

      const todayIST = getBusinessDateIST();
      if (businessDate > todayIST) {
        return res.status(400).json({
          data: null,
          error: { message: 'Cannot mark attendance for future dates.' },
        });
      }

      await assertSiteAccess(req.user, siteId);

      const worker = await Worker.findOne({
        id: workerId,
        companyId: req.user.companyId,
        siteId,
        active: true,
      }).lean();
      if (!worker) {
        return res.status(404).json({ data: null, error: { message: 'Worker not found in site' } });
      }

      const doc = await Attendance.findOneAndUpdate(
        {
          companyId: req.user.companyId,
          siteId,
          workerId: worker.id,
          businessDate,
        },
        {
          $set: {
            status: normalizedStatus,
            wageRatePaise: worker.dailyWagePaise,
            source: 'manual',
            recordedByUserId: req.user.id,
          },
          $setOnInsert: {
            id: `att-${crypto.randomUUID().slice(0, 8)}`,
          },
        },
        { upsert: true, new: true }
      ).lean();

      await Activity.create({
        id: `act-${crypto.randomUUID().slice(0, 8)}`,
        companyId: req.user.companyId,
        siteId,
        workerId: worker.id,
        action: `Attendance marked (${normalizedStatus})`,
        status: normalizedStatus,
        source: 'manual',
        timestamp: new Date().toISOString(),
        recordId: doc.id,
      });

      res.json({ data: doc, error: null });
    } catch (err) {
      next(err);
    }
  }
);

// GET /payments
router.get('/payments', requirePermission('canViewReports'), async (req, res, next) => {
  try {
    const siteId = req.query.siteId ? String(req.query.siteId) : null;
    const typeFilter = req.query.type ? String(req.query.type) : null;
    const workerId = req.query.workerId ? String(req.query.workerId) : null;

    if (!siteId) {
      return res.json({
        data: {
          siteId: null,
          overview: {
            totalWagesPaise: 0,
            totalAdvancesPaise: 0,
            totalWagePaidPaise: 0,
            amountPaidPaise: 0,
            pendingPaymentsPaise: 0,
          },
          transactions: [],
        },
        error: null,
      });
    }
    await assertSiteAccess(req.user, siteId);

    const payFilter = { companyId: req.user.companyId, siteId };
    if (typeFilter && typeFilter !== 'all') payFilter.type = typeFilter;
    if (workerId) payFilter.workerId = workerId;

    const [workers, allAttendance, allPayments, filteredPayments] = await Promise.all([
      Worker.find({ companyId: req.user.companyId, siteId, active: true }).lean(),
      Attendance.find({ companyId: req.user.companyId, siteId }).lean(),
      Payment.find({ companyId: req.user.companyId, siteId }).lean(),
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
    const result = await parseCommandPreview({ user: req.user, ...req.validatedBody });
    res.json({ data: result, error: null });
  } catch (err) {
    next(err);
  }
});

// POST /commands/manual-preview
router.post('/commands/manual-preview', validateBody(manualPreviewSchema), async (req, res, next) => {
  try {
    const { siteId, workerId, date, actions } = req.validatedBody;
    await assertSiteAccess(req.user, siteId);

    const worker = await Worker.findOne({
      id: workerId,
      companyId: req.user.companyId,
      siteId,
      active: true,
    }).lean();
    if (!worker) {
      return res.status(404).json({ data: null, error: { message: 'Worker not found in site' } });
    }
    const command = { siteId, workerId, date, actions, source: 'manual', locale: 'en-IN' };
    const previewToken = createPreviewToken({
      command,
      worker,
      companyId: req.user.companyId,
      userId: req.user.id,
    });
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
    const result = await confirmCommand({ user: req.user, ...req.validatedBody });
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
