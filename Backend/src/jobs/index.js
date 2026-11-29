'use strict';

const config = require('../config/env');
const { logger } = require('../config/logger');
const notificationScheduler = require('./notificationScheduler.job');
const tokenCleanup = require('./tokenCleanup.job');

const timers = [];

const schedule = (job, intervalMs) => {
  const timer = setInterval(() => job.run(), intervalMs);
  if (timer.unref) timer.unref();
  timers.push(timer);
  logger.info(`Background job "${job.name}" scheduled`, { intervalMs });
};

const startJobs = () => {
  if (!config.jobs.enabled) return;
  schedule(notificationScheduler, config.jobs.notificationIntervalMs);
  schedule(tokenCleanup, config.jobs.tokenCleanupIntervalMs);
};

const stopJobs = () => {
  while (timers.length) clearInterval(timers.pop());
};

module.exports = { startJobs, stopJobs };
