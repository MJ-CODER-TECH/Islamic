const { MongoMemoryReplSet } = require('mongodb-memory-server');
const fs = require('fs');
(async () => {
  const rs = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  fs.writeFileSync('/tmp/rs_uri', rs.getUri('live'));
  setInterval(() => {}, 1000);
})();
