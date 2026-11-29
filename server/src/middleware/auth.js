import jwt from 'jsonwebtoken';
import { Company, Site, User } from '../models/index.js';

export const COOKIE_NAME = 'haajari_token';

export function getJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production');
  }
  return 'haajari-dev-only-jwt-secret-change-me';
}

export function signAuthToken(userId, rememberMe = false) {
  const expiresIn = rememberMe
    ? process.env.JWT_REMEMBER_EXPIRES_IN || '30d'
    : process.env.JWT_EXPIRES_IN || '1d';
  return jwt.sign({ sub: userId }, getJwtSecret(), { expiresIn });
}

export function setAuthCookie(res, token, rememberMe = false) {
  const maxAge = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    maxAge,
    path: '/',
  });
}

export function clearAuthCookie(res) {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    path: '/',
  });
}

export function sanitizeUser(userDoc, companyDoc = null) {
  if (!userDoc) return null;
  const u = typeof userDoc.toObject === 'function' ? userDoc.toObject() : userDoc;
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    mobile: u.mobile,
    role: u.role,
    status: u.status,
    companyId: u.companyId || null,
    companyName: companyDoc?.name || u.requestedCompanyName || '',
    assignedSiteIds: u.assignedSiteIds || [],
    permissions: u.permissions || {},
    createdAt: u.createdAt,
  };
}

export async function requireAuth(req, res, next) {
  try {
    const cookieToken = req.cookies?.[COOKIE_NAME];
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const token = cookieToken || bearerToken;

    if (!token) {
      return res.status(401).json({ data: null, error: { message: 'Authentication required' } });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findOne({ id: decoded.sub }).lean();
    if (!user) {
      return res.status(401).json({ data: null, error: { message: 'Invalid session' } });
    }

    const company = user.companyId
      ? await Company.findOne({ id: user.companyId, active: true }).lean()
      : null;

    req.user = user;
    req.company = company;
    next();
  } catch {
    return res.status(401).json({ data: null, error: { message: 'Session expired or invalid' } });
  }
}

export function requireActiveAccess(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ data: null, error: { message: 'Authentication required' } });
  }
  if (req.user.status === 'pending') {
    return res.status(403).json({
      data: null,
      error: {
        code: 'PENDING_AUTHORIZATION',
        message: 'Your supervisor account is awaiting contractor verification and site assignment.',
      },
    });
  }
  if (req.user.status !== 'active' || !req.user.companyId) {
    return res.status(403).json({
      data: null,
      error: {
        code: 'ACCOUNT_INACTIVE',
        message: 'Account is suspended or not linked to an active company.',
      },
    });
  }
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        data: null,
        error: { message: 'You do not have permission to perform this action.' },
      });
    }
    next();
  };
}

export function requirePermission(permKey) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ data: null, error: { message: 'Authentication required' } });
    }
    if (req.user.role === 'contractor') return next();
    if (req.user.permissions?.[permKey] === true) return next();
    return res.status(403).json({
      data: null,
      error: { message: `Missing required permission: ${permKey}` },
    });
  };
}

export async function assertSiteAccess(user, siteId) {
  const site = await Site.findOne({ id: siteId, companyId: user.companyId, active: true }).lean();
  if (!site) {
    const err = new Error('Site not found in your company');
    err.status = 404;
    throw err;
  }
  if (user.role === 'supervisor' && !(user.assignedSiteIds || []).includes(siteId)) {
    const err = new Error('You are not assigned to this construction site');
    err.status = 403;
    throw err;
  }
  return site;
}
