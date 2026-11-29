'use strict';

const ApiError = require('../utils/ApiError');
const pick = require('../utils/pick');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { buildFilter, parseSort, buildSearchFilter } = require('../utils/query');
const { runInTransaction } = require('../utils/transaction');
const adminUserRepository = require('../repositories/adminUser.repository');
const refreshTokenRepository = require('../repositories/refreshToken.repository');
const auditService = require('./audit.service');
const { AdminUser } = require('../models');
const { ROLES, ROLE_VALUES } = require('../constants/roles');
const { ADMIN_STATUS, ADMIN_STATUS_VALUES } = require('../constants/statuses');
const { AUDIT_ACTIONS, MODULES } = require('../constants/audit');

const CREATE_FIELDS = ['name', 'email', 'password', 'role', 'permissions', 'status'];
const UPDATE_FIELDS = ['name', 'email', 'role', 'permissions', 'status'];

class AdminUserService {
  isSelf(actor, target) {
    return String(actor._id) === String(target._id);
  }

  assertCanAssignRole(actor, role) {
    if (role === ROLES.SUPER_ADMIN && actor.role !== ROLES.SUPER_ADMIN) {
      throw ApiError.forbidden('Only a super admin can assign the super_admin role');
    }
  }

  assertCanGrantPermissions(actor, permissions = []) {
    if (!permissions.length || actor.role === ROLES.SUPER_ADMIN) return;
    const own = actor.getEffectivePermissions();
    const notOwned = permissions.filter((p) => !own.includes(p));
    if (notOwned.length) throw ApiError.forbidden(`You cannot grant permissions you do not hold: ${notOwned.join(', ')}`);
  }

  assertCanManage(actor, target) {
    if (target.role === ROLES.SUPER_ADMIN && actor.role !== ROLES.SUPER_ADMIN) {
      throw ApiError.forbidden('Only a super admin can manage another super admin');
    }
  }

  async assertNotLastSuperAdmin(target) {
    if (target.role !== ROLES.SUPER_ADMIN || target.status !== ADMIN_STATUS.ACTIVE) return;
    const others = await adminUserRepository.countActiveSuperAdmins(target._id);
    if (others === 0) throw ApiError.badRequest('At least one active super admin must remain');
  }

  async list(query = {}) {
    const { page, limit } = parsePagination(query);
    const filter = buildFilter(query, {
      role: { type: 'enum', values: ROLE_VALUES },
      status: { type: 'enum', values: ADMIN_STATUS_VALUES },
    });
    const search = buildSearchFilter(query.q, { mode: 'regex', fields: ['name', 'email'] });
    if (search) Object.assign(filter, search);
    const sort = parseSort(query.sort, ['createdAt', 'name', 'email', 'role', 'status', 'lastLoginAt']);
    const { items, total } = await adminUserRepository.paginate(filter, { page, limit, sort });
    return { items, meta: buildPaginationMeta(page, limit, total) };
  }

  async getById(id) {
    const admin = await adminUserRepository.findById(id, { populate: { path: 'createdBy', select: 'name email' } });
    if (!admin) throw ApiError.notFound('Admin user not found');
    return admin;
  }

  async create(input, actor, ctx) {
    const data = pick(input, CREATE_FIELDS);
    this.assertCanAssignRole(actor, data.role);
    this.assertCanGrantPermissions(actor, data.permissions);

    if (await adminUserRepository.exists({ email: data.email.toLowerCase() })) {
      throw ApiError.conflict('An admin with this email already exists', [{ field: 'email', message: 'email already exists' }]);
    }
    const passwordHash = await AdminUser.hashPassword(data.password);
    delete data.password;
    const admin = await adminUserRepository.create({ ...data, passwordHash, createdBy: actor._id, updatedBy: actor._id });
    await auditService.record({ admin: actor, action: AUDIT_ACTIONS.CREATE, module: MODULES.USERS, resourceId: admin._id, description: `Created admin ${admin.email}`, metadata: { role: admin.role, permissions: admin.permissions }, ctx });
    return admin;
  }

  async update(id, input, actor, ctx) {
    const target = await this.getById(id);
    const data = pick(input, UPDATE_FIELDS);
    this.assertCanManage(actor, target);
    if (data.role !== undefined) this.assertCanAssignRole(actor, data.role);
    this.assertCanGrantPermissions(actor, data.permissions);

    if (this.isSelf(actor, target)) {
      if (data.role !== undefined && data.role !== target.role) throw ApiError.badRequest('You cannot change your own role');
      if (data.status !== undefined && data.status !== ADMIN_STATUS.ACTIVE) throw ApiError.badRequest('You cannot suspend or disable your own account');
    }
    const demotingSuperAdmin = data.role !== undefined && data.role !== ROLES.SUPER_ADMIN && target.role === ROLES.SUPER_ADMIN;
    const deactivating = data.status !== undefined && data.status !== ADMIN_STATUS.ACTIVE;
    if (demotingSuperAdmin || deactivating) await this.assertNotLastSuperAdmin(target);

    if (data.email && data.email.toLowerCase() !== target.email) {
      if (await adminUserRepository.exists({ email: data.email.toLowerCase(), _id: { $ne: target._id } })) {
        throw ApiError.conflict('An admin with this email already exists', [{ field: 'email', message: 'email already exists' }]);
      }
    }

    const permissionChanged = (data.role !== undefined && data.role !== target.role) || (data.permissions !== undefined && JSON.stringify(data.permissions) !== JSON.stringify(target.permissions));
    const statusChanged = data.status !== undefined && data.status !== target.status;

    Object.assign(target, data);
    target.updatedBy = actor._id;
    if (statusChanged && deactivating) await this.revokeSessions(target);
    await adminUserRepository.save(target);

    await auditService.record({ admin: actor, action: AUDIT_ACTIONS.UPDATE, module: MODULES.USERS, resourceId: target._id, description: `Updated admin ${target.email}`, metadata: { fields: Object.keys(data) }, ctx });
    if (permissionChanged) {
      await auditService.record({ admin: actor, action: AUDIT_ACTIONS.PERMISSION_CHANGE, module: MODULES.USERS, resourceId: target._id, description: `Changed role/permissions of ${target.email}`, metadata: { role: target.role, permissions: target.permissions }, ctx });
    }
    if (statusChanged) {
      await auditService.record({ admin: actor, action: AUDIT_ACTIONS.STATUS_CHANGE, module: MODULES.USERS, resourceId: target._id, description: `Changed status of ${target.email} to ${target.status}`, ctx });
    }
    return target;
  }

  async setStatus(id, status, actor, ctx) {
    const target = await this.getById(id);
    this.assertCanManage(actor, target);
    if (this.isSelf(actor, target) && status !== ADMIN_STATUS.ACTIVE) throw ApiError.badRequest('You cannot suspend or disable your own account');
    if (status !== ADMIN_STATUS.ACTIVE) await this.assertNotLastSuperAdmin(target);
    if (target.status === status) return target;

    target.status = status;
    target.updatedBy = actor._id;
    if (status === ADMIN_STATUS.ACTIVE) {
      target.failedLoginAttempts = 0;
      target.lockedUntil = undefined;
    } else {
      await this.revokeSessions(target);
    }
    await adminUserRepository.save(target);
    await auditService.record({ admin: actor, action: AUDIT_ACTIONS.STATUS_CHANGE, module: MODULES.USERS, resourceId: target._id, description: `Set status of ${target.email} to ${status}`, ctx });
    return target;
  }

  async resetPassword(id, newPassword, actor, ctx) {
    const target = await this.getById(id);
    this.assertCanManage(actor, target);
    target.passwordHash = await AdminUser.hashPassword(newPassword);
    target.passwordChangedAt = new Date();
    target.failedLoginAttempts = 0;
    target.lockedUntil = undefined;
    target.passwordResetTokenHash = undefined;
    target.passwordResetExpiresAt = undefined;
    target.updatedBy = actor._id;
    await this.revokeSessions(target);
    await adminUserRepository.save(target);
    await auditService.record({ admin: actor, action: AUDIT_ACTIONS.PASSWORD_RESET, module: MODULES.USERS, resourceId: target._id, description: `Reset password of ${target.email}`, ctx });
    return target;
  }

  async remove(id, actor, ctx) {
    const target = await this.getById(id);
    this.assertCanManage(actor, target);
    if (this.isSelf(actor, target)) throw ApiError.badRequest('You cannot delete your own account');
    await this.assertNotLastSuperAdmin(target);
    await runInTransaction(async (session) => {
      await refreshTokenRepository.deleteAllForAdmin(target._id, { session });
      await adminUserRepository.deleteById(target._id, { session });
    });
    await auditService.record({ admin: actor, action: AUDIT_ACTIONS.DELETE, module: MODULES.USERS, resourceId: target._id, description: `Deleted admin ${target.email}`, ctx });
    return target;
  }

  /** Invalidates every access + refresh token of the target (without saving). */
  async revokeSessions(target) {
    target.tokenVersion = (target.tokenVersion || 0) + 1;
    await refreshTokenRepository.revokeAllForAdmin(target._id, 'revoked_by_admin');
  }
}

module.exports = new AdminUserService();
