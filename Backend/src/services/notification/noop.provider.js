'use strict';

const { logger } = require('../../config/logger');

/**
 * Placeholder provider: never sends real push notifications.
 * Dispatches are recorded as simulated so the pipeline can be exercised safely.
 */
class NoopNotificationProvider {
  constructor() {
    this.name = 'noop';
  }

  async send({ title, targetAudience, topic }) {
    logger.info('Push notification dispatch simulated (no provider configured)', { title, targetAudience, topic });
    return { success: true, simulated: true, recipients: 0 };
  }
}

module.exports = NoopNotificationProvider;
