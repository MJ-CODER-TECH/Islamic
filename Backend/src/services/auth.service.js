'use strict';

const bcrypt = require('bcryptjs');
const config = require('../config/env');
const ApiError = require('../utils/ApiError');
const { generateToken, sha256, randomId } = require('../utils/crypto');
const { runInTransaction } = require('../utils/transaction');
const tokenService = require('./token.service');
const auditService = require('./audit.service');
const emailService = require('./email.service');
const adminUserRepository = require('../repositories/adminUser.repository');
const refreshTokenRepository = require('../repositories/refreshToken.repository');
const { AdminUser } = require('../models');
const { ADMIN_STATUS } = require('../constants/statuses');
const { AUDIT_ACTIONS, MODULES } = require('../constants/audit');

// Pre-computed hash used to equalise response timing for unknown accounts.
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 4);

class AuthService {
  async issueTokens(admin, { family, ip, userAgent, session } = {}) {
    const jti = randomId();
    const refreshToken = tokenService.signRefreshToken(admin, { family, jti });
    const accessToken = tokenService.signAccessToken(admin);
    await refreshTokenRepository.create(
      {
        tokenHash: tokenService.hashToken(refreshToken),
        admin: admin._id,
        family,
        expiresAt: new Date(Date.now() + tokenService.refreshTokenTtlMs()),
        userAgent,
        ip,
      },
      { session }
    );
    return { accessToken, refreshToken, tokenType: 'Bearer', expiresIn: tokenService.accessTokenTtlSeconds() };
  }

  async login({ email, password }, ctx = {}) {
    const admin = await adminUserRepository.findByEmailWithSecrets(email);
    if (!admin) {
      await bcrypt.compare(String(password), DUMMY_HASH);
      throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }
    if (admin.isLocked) {
      const minutes = Math.max(1, Math.ceil((admin.lockedUntil.getTime() - Date.now()) / 60000));
      throw ApiError.locked(`Account temporarily locked due to too many failed attempts. Try again in ${minutes} minute(s)`);
    }
    if (admin.status !== ADMIN_STATUS.ACTIVE) {
      throw ApiError.forbidden('Account is suspended or disabled', 'ACCOUNT_INACTIVE');
    }

    const valid = await admin.comparePassword(password);
    if (!valid) {
      await this.registerFailedAttempt(admin, ctx);
      throw ApiError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    admin.failedLoginAttempts = 0;
    admin.lockedUntil = undefined;
    admin.lastLoginAt = new Date();
    await adminUserRepository.save(admin);

    const tokens = await this.issueTokens(admin, { family: randomId(), ip: ctx.ip, userAgent: ctx.userAgent });
    await auditService.record({ admin, action: AUDIT_ACTIONS.LOGIN, module: MODULES.AUTH, resourceId: admin._id, description: 'Administrator logged in', ctx });
    return { admin: this.sanitize(admin), ...tokens };
  }

  async registerFailedAttempt(admin, ctx) {
    admin.failedLoginAttempts = (admin.failedLoginAttempts || 0) + 1;
    let locked = false;
    if (admin.failedLoginAttempts >= config.security.maxLoginAttempts) {
      admin.lockedUntil = new Date(Date.now() + config.security.lockoutMinutes * 60000);
      admin.failedLoginAttempts = 0;
      locked = true;
    }
    await adminUserRepository.save(admin);
    await auditService.record({
      admin,
      action: AUDIT_ACTIONS.LOGIN_FAILED,
      module: MODULES.AUTH,
      resourceId: admin._id,
      description: locked ? 'Account locked after repeated failed login attempts' : 'Failed login attempt',
      metadata: { locked },
      ctx,
    });
  }

  async refresh(rawRefreshToken, ctx = {}) {
    if (!rawRefreshToken) throw ApiError.unauthorized('Refresh token required', 'REFRESH_TOKEN_REQUIRED');
    try {
      tokenService.verifyRefreshToken(rawRefreshToken);
    } catch (_err) {
      throw ApiError.unauthorized('Invalid or expired refresh token', 'REFRESH_TOKEN_INVALID');
    }

    const stored = await refreshTokenRepository.findByHash(tokenService.hashToken(rawRefreshToken));
    if (!stored) throw ApiError.unauthorized('Invalid refresh token', 'REFRESH_TOKEN_INVALID');

    if (stored.revokedAt) {
      // A previously rotated token was presented again: treat the whole family as compromised.
      await refreshTokenRepository.revokeFamily(stored.family, 'reuse_detected');
      await auditService.record({ admin: stored.admin, action: AUDIT_ACTIONS.TOKEN_REUSE_DETECTED, module: MODULES.AUTH, resourceId: stored.admin, description: 'Refresh token reuse detected; session family revoked', ctx });
      throw ApiError.unauthorized('Refresh token reuse detected. Please login again', 'REFRESH_TOKEN_REUSED');
    }
    if (stored.expiresAt.getTime() <= Date.now()) throw ApiError.unauthorized('Refresh token expired', 'REFRESH_TOKEN_EXPIRED');

    const admin = await adminUserRepository.findById(stored.admin);
    if (!admin || admin.status !== ADMIN_STATUS.ACTIVE) {
      await refreshTokenRepository.revokeFamily(stored.family, 'account_inactive');
      throw ApiError.unauthorized('Account is not active', 'ACCOUNT_INACTIVE');
    }

    const tokens = await runInTransaction(async (session) => {
      const issued = await this.issueTokens(admin, { family: stored.family, ip: ctx.ip, userAgent: ctx.userAgent, session });
      stored.revokedAt = new Date();
      stored.revokedReason = 'rotated';
      stored.replacedByTokenHash = tokenService.hashToken(issued.refreshToken);
      await refreshTokenRepository.save(stored, { session });
      return issued;
    });

    return { admin: this.sanitize(admin), ...tokens };
  }

  async logout({ refreshToken, admin, allDevices = false }, ctx = {}) {
    if (admin && allDevices) {
      await refreshTokenRepository.revokeAllForAdmin(admin._id, 'logout_all');
    } else if (refreshToken) {
      const stored = await refreshTokenRepository.findByHash(tokenService.hashToken(refreshToken));
      if (stored && !stored.revokedAt && (!admin || String(stored.admin) === String(admin._id))) {
        stored.revokedAt = new Date();
        stored.revokedReason = 'logout';
        await refreshTokenRepository.save(stored);
      }
    }
    if (admin) {
      await auditService.record({ admin, action: AUDIT_ACTIONS.LOGOUT, module: MODULES.AUTH, resourceId: admin._id, description: allDevices ? 'Logged out from all devices' : 'Administrator logged out', ctx });
    }
  }

  async getProfile(adminId) {
    const admin = await adminUserRepository.findById(adminId);
    if (!admin) throw ApiError.notFound('Account not found');
    return this.sanitize(admin);
  }

  async forgotPassword(email, ctx = {}) {
    const admin = await adminUserRepository.findByEmail(email);
    // Always respond identically to avoid account enumeration.
    if (!admin || admin.status !== ADMIN_STATUS.ACTIVE) return { sent: false };

    const token = generateToken(32);
    admin.passwordResetTokenHash = sha256(token);
    admin.passwordResetExpiresAt = new Date(Date.now() + config.security.passwordResetExpiresMinutes * 60000);
    await adminUserRepository.save(admin);

    const resetUrl = `${config.urls.adminPanel.replace(/\/+$/, '')}/reset-password?token=${token}`;
    await emailService.sendPasswordResetEmail({ to: admin.email, name: admin.name, resetUrl, expiresMinutes: config.security.passwordResetExpiresMinutes });
    await auditService.record({ admin, action: AUDIT_ACTIONS.PASSWORD_RESET_REQUEST, module: MODULES.AUTH, resourceId: admin._id, description: 'Password reset requested', ctx });
    return { sent: true };
  }

  async resetPassword({ token, newPassword }, ctx = {}) {
    const admin = await adminUserRepository.findByResetTokenHash(sha256(token));
    if (!admin) throw ApiError.badRequest('Invalid or expired password reset token');
    await this.applyNewPassword(admin, newPassword);
    await auditService.record({ admin, action: AUDIT_ACTIONS.PASSWORD_RESET, module: MODULES.AUTH, resourceId: admin._id, description: 'Password reset completed', ctx });
    return { admin: this.sanitize(admin) };
  }

  async changePassword(adminId, { currentPassword, newPassword }, ctx = {}) {
    const admin = await adminUserRepository.findByIdWithSecrets(adminId);
    if (!admin) throw ApiError.notFound('Account not found');
    const valid = await admin.comparePassword(currentPassword);
    if (!valid) throw ApiError.badRequest('Current password is incorrect');
    if (currentPassword === newPassword) throw ApiError.badRequest('New password must be different from the current password');
    await this.applyNewPassword(admin, newPassword);
    await auditService.record({ admin, action: AUDIT_ACTIONS.PASSWORD_CHANGE, module: MODULES.AUTH, resourceId: admin._id, description: 'Password changed', ctx });
    // Issue a fresh session so the caller stays logged in on this device only.
    const tokens = await this.issueTokens(admin, { family: randomId(), ip: ctx.ip, userAgent: ctx.userAgent });
    return { admin: this.sanitize(admin), ...tokens };
  }

  /** Sets a new password, invalidates every existing access + refresh token. */
  async applyNewPassword(admin, newPassword) {
    admin.passwordHash = await AdminUser.hashPassword(newPassword);
    admin.passwordChangedAt = new Date();
    admin.tokenVersion = (admin.tokenVersion || 0) + 1;
    admin.passwordResetTokenHash = undefined;
    admin.passwordResetExpiresAt = undefined;
    admin.failedLoginAttempts = 0;
    admin.lockedUntil = undefined;
    await adminUserRepository.save(admin);
    await refreshTokenRepository.revokeAllForAdmin(admin._id, 'password_changed');
  }

  sanitize(admin) {
    const obj = admin.toJSON ? admin.toJSON() : { ...admin };
    delete obj.passwordHash;
    delete obj.passwordResetTokenHash;
    delete obj.passwordResetExpiresAt;
    delete obj.tokenVersion;
    obj.effectivePermissions = admin.getEffectivePermissions ? admin.getEffectivePermissions() : [];
    return obj;
  }
}

module.exports = new AuthService();
