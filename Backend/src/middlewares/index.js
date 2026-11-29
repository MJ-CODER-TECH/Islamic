'use strict';

module.exports = {
  validate: require('./validate.middleware'),
  ...require('./auth.middleware'),
  ...require('./rateLimit.middleware'),
  ...require('./upload.middleware'),
  ...require('./error.middleware'),
  ...require('./request.middleware'),
};
