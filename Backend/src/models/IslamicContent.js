'use strict';

const mongoose = require('mongoose');
const toJSONPlugin = require('./plugins/toJSON.plugin');
const publishablePlugin = require('./plugins/publishable.plugin');

const { Schema } = mongoose;

const islamicContentSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    arabicTitle: { type: String, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 140 },
    shortDescription: { type: String, trim: true, maxlength: 500 },
    content: { type: String, default: '' },
    arabicContent: { type: String, default: '' },
    englishContent: { type: String, default: '' },
    category: { type: String, required: true, trim: true, lowercase: true, maxlength: 60, index: true },
    author: { type: String, trim: true, maxlength: 120 },
    coverImage: { type: String, trim: true, maxlength: 2048 },
    tags: { type: [{ type: String, trim: true, lowercase: true, maxlength: 40 }], default: [] },
  },
  { timestamps: true }
);

islamicContentSchema.plugin(publishablePlugin);
islamicContentSchema.plugin(toJSONPlugin);
islamicContentSchema.index({ title: 'text', arabicTitle: 'text', shortDescription: 'text', tags: 'text' }, { weights: { title: 10, arabicTitle: 8, tags: 5, shortDescription: 2 }, name: 'content_text_search', language_override: 'textIndexLanguage' });

module.exports = mongoose.models.IslamicContent || mongoose.model('IslamicContent', islamicContentSchema);
