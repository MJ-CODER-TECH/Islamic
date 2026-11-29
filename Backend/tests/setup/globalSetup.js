'use strict';

const { MongoMemoryReplSet } = require('mongodb-memory-server');

module.exports = async () => {
  // A replica set is used so MongoDB transactions can be exercised in tests.
  const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
  process.env.MONGODB_URI = replSet.getUri('sdi_test');
  global.__MONGO_REPLSET__ = replSet;
};
