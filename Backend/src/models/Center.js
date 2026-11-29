'use strict';

const mongoose = require('mongoose');
const { CENTER_STATUS_VALUES } = require('../constants/statuses');
const toJSONPlugin = require('./plugins/toJSON.plugin');

const { Schema } = mongoose;

const centerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 140 },
    city: { type: String, required: true, trim: true, maxlength: 100, index: true },
    state: { type: String, trim: true, maxlength: 100, index: true },
    country: { type: String, trim: true, maxlength: 100 },
    address: { type: String, trim: true, maxlength: 500 },
    phone: { type: String, trim: true, maxlength: 30 },
    email: { type: String, trim: true, lowercase: true, maxlength: 254 },
    mapUrl: { type: String, trim: true, maxlength: 2048 },
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
    description: { type: String, default: '' },
    image: { type: String, trim: true, maxlength: 2048 },
    status: { type: String, enum: CENTER_STATUS_VALUES, default: 'active', index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
  },
  { timestamps: true }
);

centerSchema.plugin(toJSONPlugin);
centerSchema.index({ createdAt: -1 });

module.exports = mongoose.models.Center || mongoose.model('Center', centerSchema);
