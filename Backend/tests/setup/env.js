'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-0123456789-0123456789-abc';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-0123456789-0123456789-xyz';
process.env.COOKIE_SECRET = 'test-cookie-secret-0123456789-0123456789';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';
process.env.LOG_TO_FILE = 'false';
process.env.ENABLE_BACKGROUND_JOBS = 'false';
process.env.CORS_ORIGINS = 'http://allowed.test';
process.env.UPLOAD_DIR = './tests/.tmp-uploads';

process.env.MAX_LOGIN_ATTEMPTS = '5';
// Generous limits for functional tests; rateLimit.test.js overrides these before loading the app.
process.env.RATE_LIMIT_LOGIN_MAX = process.env.RATE_LIMIT_LOGIN_MAX_OVERRIDE || '1000';
process.env.RATE_LIMIT_PASSWORD_RESET_MAX = process.env.RATE_LIMIT_PASSWORD_RESET_MAX_OVERRIDE || '1000';
