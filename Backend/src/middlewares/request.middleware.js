'use strict';

const crypto = require('crypto');
const morgan = require('morgan');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const config = require('../config/env');
const { logger } = require('../config/logger');
const { redactString } = require('../utils/redact');
const ApiError = require('../utils/ApiError');

/** Assigns a request id for log correlation. */
const requestId = (req, res, next) => {
  req.id = crypto.randomUUID();
  res.setHeader('X-Request-Id', req.id);
  next();
};

/** Structured HTTP request logging. Query tokens/secrets and headers are never logged. */
const requestLogger = morgan(
  (tokens, req, res) =>
    JSON.stringify({
      method: tokens.method(req, res),
      url: redactString(tokens.url(req, res)),
      status: Number(tokens.status(req, res)),
      responseTimeMs: Number(tokens['response-time'](req, res)),
      contentLength: tokens.res(req, res, 'content-length'),
      ip: req.ip,
      userAgent: String(req.get('user-agent') || '').slice(0, 200),
      requestId: req.id,
      adminId: req.admin ? String(req.admin._id) : undefined,
    }),
  { stream: logger.stream, skip: () => config.isTest }
);

/** Removes MongoDB operators ($, .) from user supplied payloads. */
const sanitizeRequest = mongoSanitize({
  onSanitize: ({ key }) => logger.warn('Sanitized suspicious request key', { key }),
});

/** Prevents HTTP parameter pollution (?status=a&status=b -> array). */
const preventParameterPollution = hpp();

/** Optional mobile client identification for /api/v1/app routes. */
const appClientIdentifier = (req, res, next) => {
  if (!config.mobile.requireIdentifier || !config.mobile.appIdentifier) return next();
  const header = req.get('x-app-identifier');
  if (header !== config.mobile.appIdentifier) return next(ApiError.forbidden('Unknown application client'));
  return next();
};

/** HTTP basic auth used to protect API docs in production. */
const docsBasicAuth = (req, res, next) => {
  if (!config.isProduction) return next();
  const { user, password } = config.docs;
  if (!user || !password) return next(ApiError.notFound());
  const header = req.get('authorization') || '';
  const [scheme, encoded] = header.split(' ');
  if (scheme === 'Basic' && encoded) {
    const [u, p] = Buffer.from(encoded, 'base64').toString('utf8').split(':');
    const safeEqual = (a, b) => {
      const ba = Buffer.from(String(a));
      const bb = Buffer.from(String(b));
      return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
    };
    if (safeEqual(u, user) && safeEqual(p, password)) return next();
  }
  res.setHeader('WWW-Authenticate', 'Basic realm="API Documentation"');
  return next(ApiError.unauthorized());
};

module.exports = { requestId, requestLogger, sanitizeRequest, preventParameterPollution, appClientIdentifier, docsBasicAuth };
