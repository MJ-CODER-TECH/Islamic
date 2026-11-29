'use strict';

const sendSuccess = (res, { statusCode = 200, message = 'Operation successful', data = null, meta = {} } = {}) =>
  res.status(statusCode).json({ success: true, message, data, meta });

const sendCreated = (res, options = {}) =>
  sendSuccess(res, { statusCode: 201, message: 'Resource created successfully', ...options });

const sendPaginated = (res, { items, meta, message = 'Operation successful' }) =>
  sendSuccess(res, { message, data: items, meta });

module.exports = { sendSuccess, sendCreated, sendPaginated };
