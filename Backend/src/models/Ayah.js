"use strict";

const mongoose = require("mongoose");
const { QURAN_STATUS_VALUES } = require("../constants/statuses");
const toJSONPlugin = require("./plugins/toJSON.plugin");

const { Schema } = mongoose;

/**
 * ============================================================
 * WORD TIMING
 * ============================================================
 *
 * Words belong to the Ayah and contain timestamps inside the
 * single Surah audio file.
 *
 * Example:
 *
 * words: [
 *   {
 *     position: 1,
 *     text: "...",
 *     startTime: 0.00,
 *     endTime: 0.85
 *   }
 * ]
 */

const ayahWordSchema = new Schema(
  {
    position: {
      type: Number,
      required: true,
      min: 1,
    },

    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    startTime: { type: Number, min: 0, default: null },
    endTime: { type: Number, min: 0, default: null },
  },
  {
    _id: false,
  },
);

/**
 * ============================================================
 * AYAH
 * ============================================================
 *
 * IMPORTANT:
 *
 * There is NO audioUrl here.
 * There is NO audioDuration here.
 * There is NO audioStorageKey here.
 * There is NO audioReciter here.
 *
 * The complete Surah audio lives in:
 *
 *     Surah.audio
 *
 * This Ayah only tells the player:
 *
 *     "This Ayah starts at X seconds
 *      and ends at Y seconds."
 *
 * The public player seeks the same Surah audio file.
 */

const ayahSchema = new Schema(
  {
    surahId: {
      type: Schema.Types.ObjectId,
      ref: "Surah",
      required: true,
      index: true,
    },

    ayahNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 286,
    },

    arabicText: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },

    translation: {
      type: String,
      trim: true,
      maxlength: 5000,
    },

    transliteration: {
      type: String,
      trim: true,
      maxlength: 5000,
    },

    /**
     * ========================================================
     * AYAH TIMING INSIDE COMPLETE SURAH AUDIO
     * ========================================================
     */

    startTime: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    endTime: {
      type: Number,
      required: true,
      min: 0,
    },

    /**
     * ========================================================
     * WORD TIMINGS
     * ========================================================
     *
     * These timestamps also refer to the SAME complete Surah
     * audio file.
     */

    words: {
      type: [ayahWordSchema],
      default: [],
    },

    status: {
      type: String,
      enum: QURAN_STATUS_VALUES,
      default: "draft",
      index: true,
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
  },
);

/**
 * ============================================================
 * AYAH TIMING VALIDATION
 * ============================================================
 */

ayahSchema.path("endTime").validate(function validateAyahEndTime(endTime) {
  return endTime > this.startTime;
}, "Ayah endTime must be greater than startTime");

/**
 * ============================================================
 * WORD TIMING VALIDATION
 * ============================================================
 */

ayahSchema.path("words").validate(function validateWordTimings(words) {
  if (!Array.isArray(words) || words.length === 0) {
    return true;
  }

  for (let index = 0; index < words.length; index += 1) {
    const word = words[index];

    /**
     * Positions must be sequential:
     *
     * 1, 2, 3, 4...
     */
    if (word.position !== index + 1) {
      return false;
    }

    /**
     * Every word must have a valid duration.
     */
    if (word.endTime <= word.startTime) {
      return false;
    }

    /**
     * Words inside one Ayah cannot overlap.
     */
    if (index > 0 && word.startTime < words[index - 1].endTime) {
      return false;
    }

    /**
     * Word timing must remain inside the Ayah timing.
     */
    if (word.startTime < this.startTime) {
      return false;
    }

    if (word.endTime > this.endTime) {
      return false;
    }
  }

  return true;
}, "Invalid Quran word timing data");

/**
 * ============================================================
 * JSON TRANSFORMATION
 * ============================================================
 */

ayahSchema.plugin(toJSONPlugin);

/**
 * ============================================================
 * INDEX
 * ============================================================
 *
 * One Ayah number per Surah.
 */

ayahSchema.index(
  {
    surahId: 1,
    ayahNumber: 1,
  },
  {
    unique: true,
  },
);

/**
 * ============================================================
 * MODEL
 * ============================================================
 */

module.exports = mongoose.models.Ayah || mongoose.model("Ayah", ayahSchema);
