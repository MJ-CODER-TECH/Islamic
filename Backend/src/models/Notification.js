'use strict';

const mongoose = require('mongoose');
const { NOTIFICATION_STATUS_VALUES, NOTIFICATION_AUDIENCES } = require('../constants/statuses');
const toJSONPlugin = require('./plugins/toJSON.plugin');

const { Schema } = mongoose;

const notificationSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    image: { type: String, trim: true, maxlength: 2048 },
    targetAudience: { type: String, enum: NOTIFICATION_AUDIENCES, default: 'all' },
    topic: { type: String, trim: true, maxlength: 100 },
    data: { type: Schema.Types.Mixed, default: {} },
    scheduledAt: { type: Date, index: true },
    sentAt: { type: Date },
    status: { type: String, enum: NOTIFICATION_STATUS_VALUES, default: 'draft', index: true },
    provider: { type: String, trim: true, maxlength: 32 },
    providerResponse: { type: Schema.Types.Mixed },
    failureReason: { type: String, maxlength: 500 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
  },
  { timestamps: true, minimize: false }
);

notificationSchema.plugin(toJSONPlugin);
notificationSchema.index({ createdAt: -1 });

module.exports = mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
