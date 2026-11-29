'use strict';

const mongoose = require('mongoose');
const toJSONPlugin = require('./plugins/toJSON.plugin');
const publishablePlugin = require('./plugins/publishable.plugin');

const { Schema } = mongoose;

const newsArticleSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 140 },
    excerpt: { type: String, trim: true, maxlength: 500 },
    content: { type: String, default: '' },
    featuredImage: { type: String, trim: true, maxlength: 2048 },
    category: { type: String, trim: true, lowercase: true, maxlength: 60, index: true },
    author: { type: String, trim: true, maxlength: 120 },
    tags: { type: [{ type: String, trim: true, lowercase: true, maxlength: 40 }], default: [] },
  },
  { timestamps: true }
);

newsArticleSchema.plugin(publishablePlugin);
newsArticleSchema.plugin(toJSONPlugin);
newsArticleSchema.index({ title: 'text', excerpt: 'text', tags: 'text' }, { weights: { title: 10, tags: 5, excerpt: 2 }, name: 'news_text_search', language_override: 'textIndexLanguage' });

module.exports = mongoose.models.NewsArticle || mongoose.model('NewsArticle', newsArticleSchema);
