'use strict';

const refreshTokenRepository = require('../repositories/refreshToken.repository');
const { logger } = require('../config/logger');

/** Removes revoked refresh tokens older than 30 days (expired ones are removed by the TTL index). */
const run = async () => {
  try {
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const result = await refreshTokenRepository.deleteRevokedOlderThan(cutoff);
    if (result.deletedCount) logger.info('Refresh token cleanup completed', { deleted: result.deletedCount });
  } catch (err) {
    logger.error('Token cleanup job failed', { message: err.message });
  }
};

module.exports = { name: 'tokenCleanup', run };
