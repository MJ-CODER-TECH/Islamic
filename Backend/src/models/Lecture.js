'use strict';

const mongoose = require('mongoose');
const toJSONPlugin = require('./plugins/toJSON.plugin');
const publishablePlugin = require('./plugins/publishable.plugin');

const { Schema } = mongoose;

const lectureSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 140 },
    speaker: { type: String, required: true, trim: true, maxlength: 120, index: true },
    description: { type: String, default: '' },
    category: { type: String, trim: true, lowercase: true, maxlength: 60, index: true },
    language: { type: String, trim: true, lowercase: true, maxlength: 10, default: 'ur', index: true },
    thumbnail: { type: String, trim: true, maxlength: 2048 },
    audioUrl: { type: String, trim: true, maxlength: 2048 },
    videoUrl: { type: String, trim: true, maxlength: 2048 },
    duration: { type: Number, min: 0 },
    tags: { type: [{ type: String, trim: true, lowercase: true, maxlength: 40 }], default: [] },
  },
  { timestamps: true }
);

lectureSchema.plugin(publishablePlugin);
lectureSchema.plugin(toJSONPlugin);
lectureSchema.index({ title: 'text', speaker: 'text', description: 'text', tags: 'text' }, { weights: { title: 10, speaker: 8, tags: 5, description: 1 }, name: 'lecture_text_search', language_override: 'textIndexLanguage' });

module.exports = mongoose.models.Lecture || mongoose.model('Lecture', lectureSchema);
