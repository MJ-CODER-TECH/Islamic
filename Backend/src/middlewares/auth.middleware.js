'use strict';

const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const tokenService = require('../services/token.service');
const adminUserRepository = require('../repositories/adminUser.repository');
const { ADMIN_STATUS } = require('../constants/statuses');

const extractBearerToken = (req) => {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme && /^Bearer$/i.test(scheme) && token) return token.trim();
  return null;
};

/**
 * Verifies the access token and loads the admin from the database so that
 * status changes, permission changes and password changes take effect immediately.
 */
const requireAuth = asyncHandler(async (req, res, next) => {
  const token = extractBearerToken(req);
  if (!token) throw ApiError.unauthorized();

  let payload;
  try {
    payload = tokenService.verifyAccessToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') throw ApiError.unauthorized('Access token expired', 'TOKEN_EXPIRED');
    throw ApiError.unauthorized('Invalid access token', 'TOKEN_INVALID');
  }
  if (payload.type !== 'access') throw ApiError.unauthorized('Invalid token type', 'TOKEN_INVALID');

  const admin = await adminUserRepository.findById(payload.sub);
  if (!admin) throw ApiError.unauthorized('Account no longer exists', 'ACCOUNT_NOT_FOUND');
  if (admin.status !== ADMIN_STATUS.ACTIVE) throw ApiError.forbidden('Account is not active', 'ACCOUNT_INACTIVE');
  if ((payload.ver || 0) !== (admin.tokenVersion || 0)) throw ApiError.unauthorized('Session expired, please login again', 'TOKEN_REVOKED');

  req.admin = admin;
  req.auth = payload;
  return next();
});

const requireRole = (...roles) => (req, res, next) => {
  if (!req.admin) return next(ApiError.unauthorized());
  if (!roles.includes(req.admin.role)) return next(ApiError.forbidden());
  return next();
};

/** Requires ALL listed permissions. */
const requirePermission = (...permissions) => (req, res, next) => {
  if (!req.admin) return next(ApiError.unauthorized());
  const effective = req.admin.getEffectivePermissions();
  const allowed = permissions.every((permission) => effective.includes(permission));
  if (!allowed) return next(ApiError.forbidden());
  return next();
};

/** Requires at least ONE of the listed permissions. */
const requireAnyPermission = (...permissions) => (req, res, next) => {
  if (!req.admin) return next(ApiError.unauthorized());
  const effective = req.admin.getEffectivePermissions();
  const allowed = permissions.some((permission) => effective.includes(permission));
  if (!allowed) return next(ApiError.forbidden());
  return next();
};

module.exports = { requireAuth, requireRole, requirePermission, requireAnyPermission, extractBearerToken };
