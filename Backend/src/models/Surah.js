"use strict";

const mongoose = require("mongoose");
const {
  QURAN_STATUS_VALUES,
  REVELATION_TYPES,
} = require("../constants/statuses");

const toJSONPlugin = require("./plugins/toJSON.plugin");

const { Schema } = mongoose;

/**
 * ============================================================
 * SURAH AUDIO
 * ============================================================
 *
 * One complete Surah = one audio file.
 *
 * Example:
 *
 * audio: {
 *   url: "https://storage.example.com/quran/001.mp3",
 *   storageKey: "quran/surahs/001.mp3",
 *   duration: 423.5,
 *   reciter: "Authorized Reciter"
 * }
 *
 * Ayahs do NOT have separate audio files.
 */

const surahAudioSchema = new Schema(
  {
    url: {
      type: String,
      trim: true,
      maxlength: 2048,
      default: null,
    },

    storageKey: {
      type: String,
      trim: true,
      maxlength: 512,
      default: null,
    },

    duration: {
      type: Number,
      min: 0,
      default: null,
    },

    reciter: {
      type: String,
      trim: true,
      maxlength: 200,
      default: null,
    },
  },
  {
    _id: false,
  },
);

/**
 * ============================================================
 * SURAH
 * ============================================================
 */

const surahSchema = new Schema(
  {
    number: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
      max: 114,
    },

    arabicName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    transliteration: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    englishName: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    revelationType: {
      type: String,
      enum: REVELATION_TYPES,
      required: true,
    },

    totalAyahs: {
      type: Number,
      required: true,
      min: 1,
      max: 286,
    },

    order: {
      type: Number,
      min: 1,
      index: true,
    },

    status: {
      type: String,
      enum: QURAN_STATUS_VALUES,
      default: "draft",
      index: true,
    },

    /**
     * ========================================================
     * COMPLETE SURAH AUDIO
     * ========================================================
     *
     * IMPORTANT:
     *
     * This is the ONLY Quran audio file reference.
     *
     * Do NOT create:
     *   Ayah 1 MP3
     *   Ayah 2 MP3
     *   Ayah 3 MP3
     *
     * Instead:
     *
     *   Surah audio MP3
     *          ↓
     *   Ayah timestamps
     *          ↓
     *   Word timestamps
     *
     * Public website can seek this same audio file.
     */

    audio: {
      type: surahAudioSchema,
      default: () => ({
        url: null,
        storageKey: null,
        duration: null,
        reciter: null,
      }),
    },

    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "AdminUser",
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "AdminUser",
    },
  },
  {
    timestamps: true,
    minimize: false,
  },
);

/**
 * ============================================================
 * DEFAULT ORDER
 * ============================================================
 */

surahSchema.pre("validate", function setDefaultOrder(next) {
  if (!this.order) {
    this.order = this.number;
  }

  next();
});

/**
 * ============================================================
 * JSON
 * ============================================================
 */

surahSchema.plugin(toJSONPlugin);

/**
 * ============================================================
 * MODEL
 * ============================================================
 */

module.exports = mongoose.models.Surah || mongoose.model("Surah", surahSchema);
