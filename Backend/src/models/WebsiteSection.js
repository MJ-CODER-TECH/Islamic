'use strict';

const mongoose = require('mongoose');
const { WEBSITE_SECTION_KEYS } = require('../constants/website');
const toJSONPlugin = require('./plugins/toJSON.plugin');

const { Schema } = mongoose;

const websiteSectionSchema = new Schema(
  {
    key: { type: String, enum: WEBSITE_SECTION_KEYS, required: true, unique: true },
    data: { type: Schema.Types.Mixed, default: {} },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
  },
  { timestamps: true, minimize: false }
);

websiteSectionSchema.plugin(toJSONPlugin);

module.exports = mongoose.models.WebsiteSection || mongoose.model('WebsiteSection', websiteSectionSchema);
