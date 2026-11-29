'use strict';

const mongoose = require('mongoose');
const { MEDIA_TYPES } = require('../constants/statuses');
const toJSONPlugin = require('./plugins/toJSON.plugin');
const publishablePlugin = require('./plugins/publishable.plugin');

const { Schema } = mongoose;

const mediaSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 2000 },
    type: { type: String, enum: MEDIA_TYPES, required: true, index: true },
    url: { type: String, required: true, trim: true, maxlength: 2048 },
    thumbnail: { type: String, trim: true, maxlength: 2048 },
    mimeType: { type: String, trim: true, maxlength: 100 },
    size: { type: Number, min: 0 },
    duration: { type: Number, min: 0 },
    checksum: { type: String, trim: true, maxlength: 128 },
    storageKey: { type: String, trim: true, maxlength: 512 },
    storageProvider: { type: String, trim: true, maxlength: 32 },
    category: { type: String, trim: true, lowercase: true, maxlength: 60, index: true },
    tags: { type: [{ type: String, trim: true, lowercase: true, maxlength: 40 }], default: [] },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
  },
  { timestamps: true }
);

mediaSchema.plugin(publishablePlugin);
mediaSchema.plugin(toJSONPlugin);
mediaSchema.index({ title: 'text', description: 'text', tags: 'text' }, { weights: { title: 10, tags: 5, description: 1 }, name: 'media_text_search', language_override: 'textIndexLanguage' });

module.exports = mongoose.models.Media || mongoose.model('Media', mediaSchema);
