"use strict";

const mongoose = require("mongoose");
const { LANGUAGE_CODES } = require("../constants/statuses");
const toJSONPlugin = require("./plugins/toJSON.plugin");
const publishablePlugin = require("./plugins/publishable.plugin");

const { Schema } = mongoose;

const storageAssetSchema = new Schema(
  {
    url: { type: String, trim: true, maxlength: 2048 },
    storageKey: { type: String, trim: true, maxlength: 512 },
    storageProvider: { type: String, trim: true, maxlength: 32 },
    mimeType: { type: String, trim: true, maxlength: 100 },
    size: { type: Number, min: 0 },
  },
  { _id: false },
);

const bookSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 250,
      index: true,
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 250,
      unique: true,
    },

    subtitle: {
      type: String,
      trim: true,
      maxlength: 250,
    },

    author: {
      type: String,
      trim: true,
      maxlength: 200,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 5000,
    },

    language: {
      type: String,
      enum: LANGUAGE_CODES,
      required: true,
      lowercase: true,
      index: true,
    },

    category: {
      type: Schema.Types.ObjectId,
      ref: "BookCategory",
      index: true,
    },

    cover: {
      type: storageAssetSchema,
      default: undefined,
    },

    pdf: {
      type: storageAssetSchema,
      default: undefined,
    },

    totalPages: {
      type: Number,
      min: 0,
      default: 0,
    },

    totalChapters: {
      type: Number,
      min: 0,
      default: 0,
    },

    isbn: {
      type: String,
      trim: true,
      maxlength: 30,
    },

    publisher: {
      type: String,
      trim: true,
      maxlength: 200,
    },

    publishedYear: {
      type: Number,
      min: 1000,
      max: 9999,
    },

    tags: {
      type: [{ type: String, trim: true, lowercase: true, maxlength: 40 }],
      default: [],
    },

    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },

    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

bookSchema.plugin(publishablePlugin);
bookSchema.plugin(toJSONPlugin);

bookSchema.index({ status: 1, language: 1, publishedAt: -1 });
bookSchema.index({ category: 1, status: 1 });
bookSchema.index({ isFeatured: 1, status: 1 });
bookSchema.index(
  { title: "text", author: "text", description: "text", tags: "text" },
  {
    weights: { title: 10, author: 5, tags: 3, description: 1 },
    name: "books_text_search",
    default_language: "none",
    language_override: "textIndexLanguage",
  },
);

module.exports = mongoose.models.Book || mongoose.model("Book", bookSchema);
