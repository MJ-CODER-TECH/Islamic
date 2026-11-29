'use strict';

class ApiError extends Error {
  constructor(statusCode, message, { errors = [], code, isOperational = true, cause } = {}) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errors = errors;
    this.code = code;
    this.isOperational = isOperational;
    if (cause) this.cause = cause;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message = 'Bad request', errors = [], code) { return new ApiError(400, message, { errors, code }); }
  static unauthorized(message = 'Authentication required', code = 'UNAUTHORIZED') { return new ApiError(401, message, { code }); }
  static forbidden(message = 'Insufficient permissions', code = 'FORBIDDEN') { return new ApiError(403, message, { code }); }
  static notFound(message = 'Resource not found') { return new ApiError(404, message, { code: 'NOT_FOUND' }); }
  static conflict(message = 'Resource already exists', errors = []) { return new ApiError(409, message, { errors, code: 'CONFLICT' }); }
  static payloadTooLarge(message = 'Payload too large') { return new ApiError(413, message, { code: 'PAYLOAD_TOO_LARGE' }); }
  static unsupportedMediaType(message = 'Unsupported media type') { return new ApiError(415, message, { code: 'UNSUPPORTED_MEDIA_TYPE' }); }
  static unprocessable(message = 'Validation failed', errors = []) { return new ApiError(422, message, { errors, code: 'VALIDATION_ERROR' }); }
  static locked(message = 'Resource is locked') { return new ApiError(423, message, { code: 'LOCKED' }); }
  static tooManyRequests(message = 'Too many requests, please try again later') { return new ApiError(429, message, { code: 'RATE_LIMITED' }); }
  static internal(message = 'Internal server error', cause) { return new ApiError(500, message, { isOperational: false, cause, code: 'INTERNAL_ERROR' }); }
  static serviceUnavailable(message = 'Service temporarily unavailable') { return new ApiError(503, message, { code: 'SERVICE_UNAVAILABLE' }); }
}

module.exports = ApiError;
