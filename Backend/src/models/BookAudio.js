"use strict";

const mongoose = require("mongoose");
const toJSONPlugin = require("./plugins/toJSON.plugin");
const publishablePlugin = require("./plugins/publishable.plugin");

const { Schema } = mongoose;

const bookAudioSchema = new Schema(
  {
    book: {
      type: Schema.Types.ObjectId,
      ref: "Book",
      required: true,
      index: true,
    },

    chapter: {
      type: Schema.Types.ObjectId,
      ref: "BookChapter",
      index: true,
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
      maxlength: 1000,
    },

    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
    },

    storageKey: {
      type: String,
      trim: true,
      maxlength: 512,
    },

    storageProvider: {
      type: String,
      trim: true,
      maxlength: 32,
    },

    mimeType: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    size: {
      type: Number,
      min: 0,
    },

    duration: {
      type: Number,
      min: 0,
    },

    trackNumber: {
      type: Number,
      min: 1,
      default: 1,
    },

    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

bookAudioSchema.plugin(publishablePlugin);
bookAudioSchema.plugin(toJSONPlugin);

bookAudioSchema.index({ book: 1, chapter: 1, sortOrder: 1 });
bookAudioSchema.index({ book: 1, status: 1 });

module.exports =
  mongoose.models.BookAudio || mongoose.model("BookAudio", bookAudioSchema);
