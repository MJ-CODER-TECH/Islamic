"use strict";

const mongoose = require("mongoose");
const toJSONPlugin = require("./plugins/toJSON.plugin");

const { Schema } = mongoose;

const bookChapterSchema = new Schema(
  {
    book: {
      type: Schema.Types.ObjectId,
      ref: "Book",
      required: true,
      index: true,
    },

    chapterNumber: {
      type: Number,
      required: true,
      min: 1,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 250,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 2000,
    },

    pageStart: {
      type: Number,
      min: 1,
    },

    pageEnd: {
      type: Number,
      min: 1,
    },

    isFree: {
      type: Boolean,
      default: false,
    },

    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },

    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

bookChapterSchema.index({ book: 1, chapterNumber: 1 }, { unique: true });

bookChapterSchema.index({ book: 1, sortOrder: 1 });

bookChapterSchema.plugin(toJSONPlugin);

module.exports =
  mongoose.models.BookChapter ||
  mongoose.model("BookChapter", bookChapterSchema);
