'use strict';

const fs = require('fs');
const ApiError = require('../utils/ApiError');
const { logger } = require('../config/logger');

const convertError = (err) => {
  if (err instanceof ApiError) return err;

  // Mongoose validation
  if (err.name === 'ValidationError' && err.errors) {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return ApiError.unprocessable('Validation failed', errors);
  }
  // Mongoose cast errors (invalid ObjectId etc.)
  if (err.name === 'CastError') {
    return ApiError.badRequest(`Invalid value for "${err.path}"`, [{ field: err.path, message: 'Invalid value' }]);
  }
  // Duplicate key
  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    return ApiError.conflict(
      fields.length ? `Duplicate value for ${fields.join(', ')}` : 'Duplicate record',
      fields.map((f) => ({ field: f, message: `${f} already exists` }))
    );
  }
  // JWT
  if (err.name === 'TokenExpiredError') return ApiError.unauthorized('Token expired', 'TOKEN_EXPIRED');
  if (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') return ApiError.unauthorized('Invalid token', 'TOKEN_INVALID');
  // Multer
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') return ApiError.payloadTooLarge('Uploaded file exceeds the maximum allowed size');
    if (err.code === 'LIMIT_UNEXPECTED_FILE') return ApiError.badRequest('Unexpected file field');
    if (err.code === 'LIMIT_FILE_COUNT') return ApiError.badRequest('Too many files');
    return ApiError.badRequest(err.message || 'File upload error');
  }
  // body-parser
  if (err.type === 'entity.too.large') return ApiError.payloadTooLarge('Request body too large');
  if (err.type === 'entity.parse.failed') return ApiError.badRequest('Malformed request body');
  if (err.type === 'encoding.unsupported') return ApiError.unsupportedMediaType();
  // Mongo driver / mongoose errors -> generic
  if (err.name === 'MongoServerError' || err.name === 'MongoError' || err.name === 'MongooseError' || err.name === 'MongoNetworkError') {
    return ApiError.internal('Internal server error', err);
  }
  // Errors thrown by third-party middleware with a status
  const status = err.statusCode || err.status;
  if (Number.isInteger(status) && status >= 400 && status < 500) {
    return new ApiError(status, err.message || 'Request error', { code: err.code });
  }
  return ApiError.internal('Internal server error', err);
};

const cleanupUploadedTempFile = (req) => {
  if (req && req.file && req.file.path) fs.promises.unlink(req.file.path).catch(() => {});
};

const notFoundHandler = (req, res, next) => next(ApiError.notFound('Resource not found'));

/**
 * Centralised error handler. `exposeDetails` must be false in production so that
 * stack traces, internal messages and paths are never leaked.
 */
const createErrorHandler = ({ exposeDetails = false } = {}) => (err, req, res, next) => {
  const apiError = convertError(err);
  cleanupUploadedTempFile(req);

  const logMeta = { method: req.method, path: req.originalUrl, statusCode: apiError.statusCode, requestId: req.id, ip: req.ip };
  if (apiError.statusCode >= 500 || !apiError.isOperational) {
    logger.error(err.message || 'Unhandled error', { ...logMeta, stack: err.stack, name: err.name, code: err.code });
  } else {
    logger.debug(apiError.message, logMeta);
  }

  if (res.headersSent) return next(err);

  const isServerError = apiError.statusCode >= 500;
  const body = {
    success: false,
    message: isServerError && !exposeDetails ? 'Internal server error' : apiError.message,
    errors: Array.isArray(apiError.errors) ? apiError.errors : [],
  };
  if (apiError.code) body.code = apiError.code;
  if (exposeDetails && isServerError) {
    body.debug = { name: err.name, message: err.message, stack: err.stack };
  }
  return res.status(apiError.statusCode).json(body);
};

module.exports = { convertError, notFoundHandler, createErrorHandler };
