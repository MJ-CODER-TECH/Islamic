'use strict';

const BaseRepository = require('./base.repository');
const { AdminUser } = require('../models');
const { ROLES } = require('../constants/roles');

class AdminUserRepository extends BaseRepository {
  constructor() {
    super(AdminUser);
  }

  findByEmail(email, options = {}) {
    return this.findOne({ email: String(email).toLowerCase().trim() }, options);
  }

  /** Includes the password hash for credential verification only. */
  findByEmailWithSecrets(email) {
    return this.model.findOne({ email: String(email).toLowerCase().trim() }).select('+passwordHash').exec();
  }

  findByIdWithSecrets(id) {
    return this.model.findById(id).select('+passwordHash').exec();
  }

  findByResetTokenHash(tokenHash) {
    return this.model
      .findOne({ passwordResetTokenHash: tokenHash, passwordResetExpiresAt: { $gt: new Date() } })
      .select('+passwordHash +passwordResetTokenHash +passwordResetExpiresAt')
      .exec();
  }

  countActiveSuperAdmins(excludeId) {
    const filter = { role: ROLES.SUPER_ADMIN, status: 'active' };
    if (excludeId) filter._id = { $ne: excludeId };
    return this.count(filter);
  }
}

module.exports = new AdminUserRepository();
