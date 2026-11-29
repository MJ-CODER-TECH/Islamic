'use strict';

/**
 * Development helper: starts a throw-away in-memory MongoDB replica set and boots the API
 * against it. Useful when no local MongoDB is installed. DATA IS DISCARDED ON EXIT.
 *
 *   npm run dev:memory
 *   SEED=true npm run dev:memory   -> also runs the development seed first
 */

const { MongoMemoryReplSet } = require('mongodb-memory-server');
const { spawn } = require('child_process');
const path = require('path');

(async () => {
  const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
  process.env.MONGODB_URI = replSet.getUri('sunni_dawate_islami_dev');
  process.env.NODE_ENV = process.env.NODE_ENV || 'development';
  // eslint-disable-next-line no-console
  console.log(`[dev:memory] In-memory MongoDB started`);

  if (process.env.SEED === 'true') {
    // Async spawn: the parent event loop must keep draining mongod's output while seeding.
    const code = await new Promise((resolve) => {
      spawn(process.execPath, [path.join(__dirname, 'seed.js')], { stdio: 'inherit', env: process.env }).on('exit', resolve);
    });
    if (code !== 0) {
      await replSet.stop();
      process.exit(code || 1);
    }
  }

  const stop = async () => {
    await replSet.stop().catch(() => {});
  };
  process.on('exit', () => { replSet.stop().catch(() => {}); });
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);

  require('../src/server'); // eslint-disable-line global-require
})().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('[dev:memory] failed to start', err.message);
  process.exit(1);
});
