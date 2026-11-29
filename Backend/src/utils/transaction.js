'use strict';

const mongoose = require('mongoose');
const { logger } = require('../config/logger');

const isTransactionUnsupported = (err) =>
  Boolean(err) && (err.code === 20 || /Transaction numbers are only allowed|replica set member or mongos/i.test(err.message || ''));

/**
 * Runs `work(session)` inside a MongoDB transaction.
 * Falls back to a non-transactional run when the deployment is a standalone server
 * (transactions require a replica set). Repositories must tolerate a null session.
 */
const runInTransaction = async (work) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
    if (isTransactionUnsupported(err)) {
      logger.warn('MongoDB transactions unsupported on this deployment; executing without a transaction');
      return work(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
};

module.exports = { runInTransaction };
