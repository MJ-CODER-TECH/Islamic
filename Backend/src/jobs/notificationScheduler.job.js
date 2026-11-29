'use strict';

const notificationService = require('../services/notification.service');
const { logger } = require('../config/logger');

/** Dispatches scheduled notifications whose time has come. */
const run = async () => {
  try {
    const processed = await notificationService.processDue();
    if (processed) logger.info('Scheduled notifications processed', { processed });
  } catch (err) {
    logger.error('Notification scheduler job failed', { message: err.message });
  }
};

module.exports = { name: 'notificationScheduler', run };
