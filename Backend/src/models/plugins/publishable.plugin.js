'use strict';

const { Schema } = require('mongoose');
const { CONTENT_STATUS_VALUES } = require('../../constants/statuses');

/**
 * Adds shared publishing fields + author references to content models.
 */
module.exports = function publishablePlugin(schema, { statuses = CONTENT_STATUS_VALUES, defaultStatus = 'draft' } = {}) {
  schema.add({
    status: { type: String, enum: statuses, default: defaultStatus },
    featured: { type: Boolean, default: false },
    publishedAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
  });
  schema.index({ status: 1, publishedAt: -1 });
  schema.index({ createdAt: -1 });
};
