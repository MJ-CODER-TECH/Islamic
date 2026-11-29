'use strict';

const fs = require('fs');
const path = require('path');

module.exports = async () => {
  if (global.__MONGO_REPLSET__) await global.__MONGO_REPLSET__.stop();
  fs.rmSync(path.resolve(__dirname, '../.tmp-uploads'), { recursive: true, force: true });
};
