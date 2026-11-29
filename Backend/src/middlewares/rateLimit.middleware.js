'use strict';

const { rateLimit } = require('express-rate-limit');
const config = require('../config/env');
const ApiError = require('../utils/ApiError');

const createLimiter = ({ windowMs, max, message, skipSuccessfulRequests = false }) =>
  rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests,
    skip: () => max <= 0,
    handler: (req, res, next) => next(ApiError.tooManyRequests(message)),
  });

const globalLimiter = createLimiter({ ...config.rateLimit.global, message: 'Too many requests, please try again later' });
const publicLimiter = createLimiter({ ...config.rateLimit.public, message: 'Too many requests, please slow down' });
const adminLimiter = createLimiter({ ...config.rateLimit.admin, message: 'Too many admin requests, please try again later' });
const uploadLimiter = createLimiter({ ...config.rateLimit.upload, message: 'Upload limit reached, please try again later' });

// Only failed logins count towards the limit; combined with account lockout this stops brute force.
const loginLimiter = createLimiter({
  ...config.rateLimit.login,
  skipSuccessfulRequests: true,
  message: 'Too many login attempts. Please try again later',
});

const passwordResetLimiter = createLimiter({
  ...config.rateLimit.passwordReset,
  message: 'Too many password reset requests. Please try again later',
});

module.exports = { globalLimiter, publicLimiter, adminLimiter, uploadLimiter, loginLimiter, passwordResetLimiter };
