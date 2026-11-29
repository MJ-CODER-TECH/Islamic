'use strict';

/** Extracts non-sensitive request metadata used for auditing. */
const requestContext = (req) => ({
  ip: req.ip,
  userAgent: String(req.get('user-agent') || '').slice(0, 512),
  requestId: req.id,
});

module.exports = requestContext;
