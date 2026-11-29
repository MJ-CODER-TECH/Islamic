'use strict';

const mongoose = require('mongoose');
const { AUDIT_ACTION_VALUES, MODULE_VALUES } = require('../constants/audit');
const toJSONPlugin = require('./plugins/toJSON.plugin');

const { Schema } = mongoose;

const auditLogSchema = new Schema(
  {
    admin: { type: Schema.Types.ObjectId, ref: 'AdminUser', index: true },
    adminEmail: { type: String, lowercase: true, trim: true },
    action: { type: String, enum: AUDIT_ACTION_VALUES, required: true, index: true },
    module: { type: String, enum: MODULE_VALUES, required: true, index: true },
    resourceId: { type: String, maxlength: 64 },
    description: { type: String, maxlength: 1000 },
    ipAddress: { type: String, maxlength: 64 },
    userAgent: { type: String, maxlength: 512 },
    timestamp: { type: Date, default: Date.now, index: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, minimize: false }
);

auditLogSchema.plugin(toJSONPlugin);
auditLogSchema.index({ module: 1, action: 1, timestamp: -1 });

module.exports = mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);
