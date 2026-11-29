'use strict';

const mongoose = require('mongoose');
const config = require('./env');
const { logger } = require('./logger');

mongoose.set('strictQuery', true);
mongoose.set('strict', true);

const READY_STATES = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };

let listenersAttached = false;

const attachListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;
  mongoose.connection.on('connected', () => logger.info('MongoDB connection established'));
  mongoose.connection.on('disconnected', () => logger.warn('MongoDB connection lost'));
  mongoose.connection.on('reconnected', () => logger.info('MongoDB reconnected'));
  mongoose.connection.on('error', (err) => logger.error('MongoDB connection error', { message: err.message }));
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Connects to MongoDB with retry + exponential backoff.
 * Resolves only once a connection has been established.
 */
const connectDatabase = async ({ uri = config.mongo.uri, maxRetries = config.mongo.maxRetries, retryDelayMs = config.mongo.retryDelayMs } = {}) => {
  attachListeners();
  let attempt = 0;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    attempt += 1;
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 20,
        autoIndex: false,
      });
      await ensureIndexes();
      return mongoose.connection;
    } catch (err) {
      // Never log the URI: it can contain credentials.
      logger.error(`MongoDB connection attempt ${attempt} failed`, { message: err.message });
      if (attempt > maxRetries) throw new Error('Unable to connect to MongoDB after multiple attempts');
      const delay = Math.min(retryDelayMs * 2 ** (attempt - 1), 30000);
      logger.warn(`Retrying MongoDB connection in ${delay}ms`);
      await sleep(delay);
    }
  }
};

/**
 * Creates any missing indexes for all registered models (text/unique/TTL indexes included).
 * Only *missing* indexes are created; nothing is dropped. Runs before traffic is accepted.
 */
const ensureIndexes = async () => {
  require('../models'); // eslint-disable-line global-require
  const models = Object.values(mongoose.models);
  // Sequential on purpose: concurrent index builds on freshly created collections can stall on replica sets.
  for (const model of models) {
    // eslint-disable-next-line no-await-in-loop
    await model.createIndexes();
  }
  logger.info('MongoDB indexes verified', { models: models.length });
};

const disconnectDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info('MongoDB connection closed');
  }
};

const getDatabaseStatus = () => READY_STATES[mongoose.connection.readyState] || 'unknown';
const isDatabaseConnected = () => mongoose.connection.readyState === 1;

module.exports = { connectDatabase, disconnectDatabase, ensureIndexes, getDatabaseStatus, isDatabaseConnected, mongoose };
