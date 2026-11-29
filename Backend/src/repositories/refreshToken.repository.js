'use strict';

const BaseRepository = require('./base.repository');
const { RefreshToken } = require('../models');

class RefreshTokenRepository extends BaseRepository {
  constructor() {
    super(RefreshToken);
  }

  findByHash(tokenHash, options = {}) {
    return this.findOne({ tokenHash }, options);
  }

  revokeFamily(family, reason = 'revoked', { session } = {}) {
    return this.updateMany({ family, revokedAt: null }, { $set: { revokedAt: new Date(), revokedReason: reason } }, { session });
  }

  revokeAllForAdmin(adminId, reason = 'revoked', { session } = {}) {
    return this.updateMany({ admin: adminId, revokedAt: null }, { $set: { revokedAt: new Date(), revokedReason: reason } }, { session });
  }

  deleteAllForAdmin(adminId, { session } = {}) {
    return this.deleteMany({ admin: adminId }, { session });
  }

  deleteRevokedOlderThan(date) {
    return this.deleteMany({ revokedAt: { $lte: date } });
  }
}

module.exports = new RefreshTokenRepository();
