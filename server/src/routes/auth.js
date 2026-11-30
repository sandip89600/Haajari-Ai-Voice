import express from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import {
  Activity,
  Attendance,
  CommandReceipt,
  Company,
  Payment,
  Site,
  User,
  Worker,
} from '../models/index.js';
import { validateBody } from '../middleware/validate.js';
import {
  clearAuthCookie,
  requireAuth,
  sanitizeUser,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth.js';

const router = express.Router();

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required').max(100),
    email: z.string().trim().email('Valid email address is required').max(120),
    mobile: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{10,15}$/, 'Valid 10-15 digit mobile number is required'),
    companyName: z.string().trim().min(2, 'Company name is required').max(120),
    role: z.enum(['contractor', 'supervisor']),
    password: z.string().min(8, 'Password must be at least 8 characters').max(100),
    confirmPassword: z.string().min(8).max(100),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required'),
  password: z.string().optional().default(''),
  rememberMe: z.boolean().optional().default(false),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
});

const resetPasswordSchema = z
  .object({
    token: z.string().min(10, 'Reset token is required'),
    password: z.string().min(8, 'Password must be at least 8 characters').max(100),
    confirmPassword: z.string().min(8).max(100),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  mobile: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{10,15}$/)
    .optional(),
});

const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Password is required to delete your account'),
});

// POST /api/auth/register
router.post('/register', validateBody(registerSchema), async (req, res, next) => {
  try {
    const { fullName, email, mobile, companyName, role, password } = req.validatedBody;
    const normalizedEmail = email.toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail }).lean();
    if (existing) {
      return res.status(409).json({
        data: null,
        error: { message: 'An account with this email already exists.' },
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userId = `usr-${crypto.randomUUID().slice(0, 10)}`;

    let company = null;
    let status = 'active';
    let companyId = null;

    if (role === 'contractor') {
      companyId = `cmp-${crypto.randomUUID().slice(0, 10)}`;
      company = await Company.create({
        id: companyId,
        name: companyName,
        ownerUserId: userId,
        active: true,
      });
    } else {
      // Supervisors MUST be verified and authorized by a contractor before accessing company data.
      status = 'pending';
      companyId = null;
    }

    const user = await User.create({
      id: userId,
      fullName,
      email: normalizedEmail,
      mobile,
      passwordHash,
      role,
      status,
      companyId,
      requestedCompanyName: companyName,
      assignedSiteIds: [],
      permissions:
        role === 'contractor'
          ? {
              canMarkAttendance: true,
              canManageWorkers: true,
              canViewReports: true,
              canRecordPayments: true,
            }
          : {
              canMarkAttendance: true,
              canManageWorkers: false,
              canViewReports: true,
              canRecordPayments: false,
            },
    });

    const token = signAuthToken(user.id, false);
    setAuthCookie(res, token, false);

    res.status(201).json({
      data: {
        user: sanitizeUser(user, company),
        token,
      },
      error: null,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login (Dummy/Demo mode: accepts any email and password)
router.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password, rememberMe } = req.validatedBody;
    const normalizedEmail = email.toLowerCase();
    let user = await User.findOne({ email: normalizedEmail }).lean();

    if (!user) {
      const userId = `usr-${crypto.randomUUID().slice(0, 10)}`;
      const companyId = `cmp-${crypto.randomUUID().slice(0, 10)}`;
      const namePart = normalizedEmail.split('@')[0] || 'Demo Contractor';
      const displayName = namePart
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .slice(0, 60);

      await Company.create({
        id: companyId,
        name: `${displayName} Builders`,
        ownerUserId: userId,
        active: true,
      });

      const siteId = `site-${crypto.randomUUID().slice(0, 8)}`;
      await Site.create({
        id: siteId,
        companyId,
        name: 'Demo Construction Site',
        location: 'Pune, MH',
        active: true,
      });

      const passwordHash = await bcrypt.hash(password || 'demo1234', 10);
      const created = await User.create({
        id: userId,
        fullName: displayName,
        email: normalizedEmail,
        mobile: '9876543210',
        passwordHash,
        role: 'contractor',
        status: 'active',
        companyId,
        requestedCompanyName: `${displayName} Builders`,
        assignedSiteIds: [siteId],
        permissions: {
          canMarkAttendance: true,
          canManageWorkers: true,
          canViewReports: true,
          canRecordPayments: true,
        },
      });
      user = created.toObject();
    }

    const company = user.companyId
      ? await Company.findOne({ id: user.companyId, active: true }).lean()
      : null;

    const token = signAuthToken(user.id, rememberMe);
    setAuthCookie(res, token, rememberMe);

    res.json({
      data: {
        user: sanitizeUser(user, company),
        token,
      },
      error: null,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  clearAuthCookie(res);
  res.json({ data: { loggedOut: true }, error: null });
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    let sites = [];
    if (req.user.status === 'active' && req.user.companyId) {
      const siteFilter = { companyId: req.user.companyId, active: true };
      if (req.user.role === 'supervisor') {
        siteFilter.id = { $in: req.user.assignedSiteIds || [] };
      }
      sites = await Site.find(siteFilter).sort({ name: 1 }).lean();
    }

    res.json({
      data: {
        user: sanitizeUser(req.user, req.company),
        company: req.company ? { id: req.company.id, name: req.company.name } : null,
        sites,
      },
      error: null,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/auth/profile
router.patch('/profile', requireAuth, validateBody(updateProfileSchema), async (req, res, next) => {
  try {
    const updates = {};
    if (req.validatedBody.fullName) updates.fullName = req.validatedBody.fullName;
    if (req.validatedBody.mobile) updates.mobile = req.validatedBody.mobile;

    const updated = await User.findOneAndUpdate(
      { id: req.user.id },
      { $set: updates },
      { new: true }
    ).lean();

    res.json({
      data: { user: sanitizeUser(updated, req.company) },
      error: null,
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/auth/account
router.delete('/account', requireAuth, validateBody(deleteAccountSchema), async (req, res, next) => {
  try {
    const valid = await bcrypt.compare(req.validatedBody.password, req.user.passwordHash);
    if (!valid) {
      return res.status(401).json({
        data: null,
        error: { message: 'Incorrect password. Account was not deleted.' },
      });
    }

    if (req.user.role === 'contractor' && req.user.companyId) {
      const companyId = req.user.companyId;
      await Promise.all([
        Worker.deleteMany({ companyId }),
        Attendance.deleteMany({ companyId }),
        Payment.deleteMany({ companyId }),
        CommandReceipt.deleteMany({ companyId }),
        Activity.deleteMany({ companyId }),
        Site.deleteMany({ companyId }),
        Company.deleteOne({ id: companyId }),
        User.updateMany(
          { companyId, role: 'supervisor' },
          { $set: { companyId: null, status: 'pending', assignedSiteIds: [] } }
        ),
      ]);
    }

    await User.deleteOne({ id: req.user.id });
    clearAuthCookie(res);

    res.json({ data: { deleted: true }, error: null });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', validateBody(forgotPasswordSchema), async (req, res, next) => {
  try {
    const email = req.validatedBody.email.toLowerCase();
    const user = await User.findOne({ email }).lean();

    let devResetToken = null;
    if (user) {
      const rawToken = crypto.randomBytes(24).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

      await User.updateOne(
        { id: user.id },
        { $set: { resetTokenHash: tokenHash, resetTokenExpiresAt: expiresAt } }
      );

      // In non-production, return token for local testing when no SMTP provider is configured.
      if (process.env.NODE_ENV !== 'production') {
        devResetToken = rawToken;
      }
    }

    res.json({
      data: {
        message: 'If an account exists for this email, password reset instructions have been generated.',
        ...(devResetToken ? { devResetToken } : {}),
      },
      error: null,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', validateBody(resetPasswordSchema), async (req, res, next) => {
  try {
    const { token, password } = req.validatedBody;
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetTokenHash: tokenHash,
      resetTokenExpiresAt: { $gt: new Date() },
    }).lean();

    if (!user) {
      return res.status(400).json({
        data: null,
        error: { message: 'Reset token is invalid or has expired.' },
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await User.updateOne(
      { id: user.id },
      {
        $set: { passwordHash },
        $unset: { resetTokenHash: '', resetTokenExpiresAt: '' },
      }
    );

    res.json({
      data: { message: 'Password has been reset successfully. You can now log in.' },
      error: null,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
