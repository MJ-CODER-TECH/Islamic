"use strict";

const { body, param, query } = require("express-validator");

const mongoose = require("mongoose");

const {
  QURAN_STATUS_VALUES,
  REVELATION_TYPES,
} = require("../constants/statuses");

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

/**
 * Validate MongoDB ObjectId.
 */
const objectId = (field, { required = false } = {}) => {
  let validator = body(field);

  if (required) {
    validator = validator.notEmpty().withMessage(`${field} is required`);
  } else {
    validator = validator.optional({
      nullable: true,
      checkFalsy: true,
    });
  }

  return validator.custom((value) => {
    if (value === undefined || value === null || value === "") {
      return true;
    }

    if (!mongoose.Types.ObjectId.isValid(String(value))) {
      throw new Error(`${field} must be a valid MongoDB ObjectId`);
    }

    return true;
  });
};

/**
 * Optional string.
 */
const optionalString = (field, { max = 5000 } = {}) =>
  body(field)
    .optional({
      nullable: true,
      checkFalsy: true,
    })
    .isString()
    .withMessage(`${field} must be a string`)
    .isLength({
      max,
    })
    .withMessage(`${field} must not exceed ${max} characters`);

/**
 * Required string.
 */
const requiredString = (field, { max = 5000 } = {}) =>
  body(field)
    .notEmpty()
    .withMessage(`${field} is required`)
    .isString()
    .withMessage(`${field} must be a string`)
    .isLength({
      max,
    })
    .withMessage(`${field} must not exceed ${max} characters`);

/**
 * Integer field.
 */
const integerField = (field, { min, max, required = false } = {}) => {
  let validator = body(field);

  if (required) {
    validator = validator.notEmpty().withMessage(`${field} is required`);
  } else {
    validator = validator.optional({
      nullable: true,
      checkFalsy: true,
    });
  }

  validator = validator
    .isInt({
      ...(min !== undefined ? { min } : {}),
      ...(max !== undefined ? { max } : {}),
    })
    .withMessage(() => {
      if (min !== undefined && max !== undefined) {
        return `${field} must be between ${min} and ${max}`;
      }

      if (min !== undefined) {
        return `${field} must be at least ${min}`;
      }

      if (max !== undefined) {
        return `${field} must be at most ${max}`;
      }

      return `${field} must be an integer`;
    });

  return validator;
};

/**
 * Number field.
 */
const numberField = (field, { min = 0, required = false } = {}) => {
  let validator = body(field);

  if (required) {
    validator = validator.notEmpty().withMessage(`${field} is required`);
  } else {
    validator = validator.optional({
      nullable: true,
      checkFalsy: true,
    });
  }

  return validator
    .isFloat({
      min,
    })
    .withMessage(`${field} must be a number greater than or equal to ${min}`);
};

/**
 * Enum field.
 *
 * Handles:
 *   Meccan -> meccan
 *   MEDINAN -> medinan
 */
const enumField = (
  field,
  values,
  { required = false, normalizeCase = true } = {},
) => {
  let validator = body(field);

  if (required) {
    validator = validator.notEmpty().withMessage(`${field} is required`);
  } else {
    validator = validator.optional({
      nullable: true,
      checkFalsy: true,
    });
  }

  if (normalizeCase) {
    validator = validator.customSanitizer((value) => {
      if (value === undefined || value === null || value === "") {
        return value;
      }

      const normalized = String(value).trim().toLowerCase();

      return normalized;
    });
  }

  return validator
    .isIn(values)
    .withMessage(`${field} must be one of: ${values.join(", ")}`);
};

/**
 * URL / storage path field.
 *
 * Allows:
 *
 * https://example.com/audio.mp3
 * http://example.com/audio.mp3
 * /uploads/audio/001.mp3
 * /uploads/images/example.jpg
 *
 * Empty value is allowed when the field is optional.
 */
const url = (field, { required = false } = {}) => {
  let validator = body(field);

  if (required) {
    validator = validator.notEmpty().withMessage(`${field} is required`);
  } else {
    validator = validator.optional({
      nullable: true,
      checkFalsy: true,
    });
  }

  return validator
    .isString()
    .withMessage(`${field} must be a string`)
    .custom((value) => {
      if (value === undefined || value === null || value === "") {
        return true;
      }

      const valueString = String(value).trim();

      /*
       * HTTP / HTTPS URL
       */
      if (/^https?:\/\/.+/i.test(valueString)) {
        return true;
      }

      /*
       * Local storage path
       *
       * Example:
       * /uploads/audio/001.mp3
       */
      if (valueString.startsWith("/")) {
        return true;
      }

      /*
       * Relative storage path
       *
       * Example:
       * uploads/audio/001.mp3
       */
      if (valueString.startsWith("uploads/")) {
        return true;
      }

      throw new Error(
        `${field} must be a valid HTTP/HTTPS URL or storage path`,
      );
    });
};

/*
|--------------------------------------------------------------------------
| Surah Audio
|--------------------------------------------------------------------------
*/

const surahAudioValidation = [
  body("audio")
    .optional({
      nullable: true,
    })
    .custom((value) => {
      if (value === null || value === undefined || value === "") {
        return true;
      }

      if (typeof value !== "object" || Array.isArray(value)) {
        throw new Error("audio must be an object");
      }

      return true;
    }),

  body("audio.url")
    .optional({
      nullable: true,
      checkFalsy: true,
    })
    .isString()
    .withMessage("audio.url must be a string")
    .custom((value) => {
      if (value === undefined || value === null || value === "") {
        return true;
      }

      const urlValue = String(value).trim();

      /*
       * Full URL
       */
      if (/^https?:\/\/.+/i.test(urlValue)) {
        return true;
      }

      /*
       * Local Express storage
       */
      if (urlValue.startsWith("/")) {
        return true;
      }

      /*
       * Relative storage key/path
       */
      if (urlValue.startsWith("uploads/")) {
        return true;
      }

      throw new Error(
        "audio.url must be a valid HTTP/HTTPS URL or storage path",
      );
    }),

  body("audio.storageKey")
    .optional({
      nullable: true,
      checkFalsy: true,
    })
    .isString()
    .withMessage("audio.storageKey must be a string")
    .isLength({
      max: 512,
    })
    .withMessage("audio.storageKey must not exceed 512 characters"),

  body("audio.duration")
    .optional({
      nullable: true,
      checkFalsy: true,
    })
    .isFloat({
      min: 0,
    })
    .withMessage("audio.duration must be a non-negative number"),

  body("audio.reciter")
    .optional({
      nullable: true,
      checkFalsy: true,
    })
    .isString()
    .withMessage("audio.reciter must be a string")
    .isLength({
      max: 200,
    })
    .withMessage("audio.reciter must not exceed 200 characters"),
];

/*
|--------------------------------------------------------------------------
| PDF validators
|--------------------------------------------------------------------------
*/

const pdfCreate = [
  requiredString("title", {
    max: 300,
  }),

  url("url"),

  body("storageKey")
    .optional({
      nullable: true,
      checkFalsy: true,
    })
    .isString()
    .withMessage("storageKey must be a string")
    .isLength({
      max: 512,
    })
    .withMessage("storageKey must not exceed 512 characters"),

  body("isActive")
    .optional()
    .isBoolean()
    .withMessage("isActive must be a boolean"),
];

const pdfUpdate = [
  optionalString("title", {
    max: 300,
  }),

  url("url"),

  body("storageKey")
    .optional({
      nullable: true,
      checkFalsy: true,
    })
    .isString()
    .withMessage("storageKey must be a string")
    .isLength({
      max: 512,
    })
    .withMessage("storageKey must not exceed 512 characters"),

  body("isActive")
    .optional()
    .isBoolean()
    .withMessage("isActive must be a boolean"),
];

/*
|--------------------------------------------------------------------------
| Surah Create
|--------------------------------------------------------------------------
*/

const surahCreate = [
  integerField("number", {
    min: 1,
    max: 114,
    required: true,
  }),

  requiredString("arabicName", {
    max: 100,
  }),

  requiredString("transliteration", {
    max: 100,
  }),

  optionalString("englishName", {
    max: 100,
  }),

  /*
   * IMPORTANT:
   *
   * Frontend can send:
   *   "Meccan"
   *   "meccan"
   *   "MECCAN"
   *
   * This converts it to:
   *   "meccan"
   */
  body("revelationType")
    .notEmpty()
    .withMessage("revelationType is required")
    .customSanitizer((value) => {
      if (value === undefined || value === null) {
        return value;
      }

      const normalized = String(value).trim().toLowerCase();

      return normalized;
    })
    .isIn(REVELATION_TYPES)
    .withMessage(
      `revelationType must be one of: ${REVELATION_TYPES.join(", ")}`,
    ),

  integerField("totalAyahs", {
    min: 1,
    max: 286,
    required: true,
  }),

  integerField("order", {
    min: 1,
    max: 114,
  }),

  body("status")
    .optional({
      nullable: true,
      checkFalsy: true,
    })
    .customSanitizer((value) => {
      if (value === undefined || value === null || value === "") {
        return value;
      }

      return String(value).trim().toLowerCase();
    })
    .isIn(QURAN_STATUS_VALUES)
    .withMessage(`status must be one of: ${QURAN_STATUS_VALUES.join(", ")}`),

  body("metadata").optional({
    nullable: true,
  }),

  ...surahAudioValidation,
];

/*
|--------------------------------------------------------------------------
| Surah Update
|--------------------------------------------------------------------------
*/

const surahUpdate = [
  integerField("number", {
    min: 1,
    max: 114,
  }),

  optionalString("arabicName", {
    max: 100,
  }),

  optionalString("transliteration", {
    max: 100,
  }),

  optionalString("englishName", {
    max: 100,
  }),

  body("revelationType")
    .optional({
      nullable: true,
      checkFalsy: true,
    })
    .customSanitizer((value) => {
      if (value === undefined || value === null || value === "") {
        return value;
      }

      return String(value).trim().toLowerCase();
    })
    .isIn(REVELATION_TYPES)
    .withMessage(
      `revelationType must be one of: ${REVELATION_TYPES.join(", ")}`,
    ),

  integerField("totalAyahs", {
    min: 1,
    max: 286,
  }),

  integerField("order", {
    min: 1,
    max: 114,
  }),

  body("status")
    .optional({
      nullable: true,
      checkFalsy: true,
    })
    .customSanitizer((value) => {
      if (value === undefined || value === null || value === "") {
        return value;
      }

      return String(value).trim().toLowerCase();
    })
    .isIn(QURAN_STATUS_VALUES)
    .withMessage(`status must be one of: ${QURAN_STATUS_VALUES.join(", ")}`),

  body("metadata").optional({
    nullable: true,
  }),

  ...surahAudioValidation,
];

/*
|--------------------------------------------------------------------------
| Ayah Word Timings
|--------------------------------------------------------------------------
*/

const wordTimingValidation = body("words")
  .optional({
    nullable: true,
  })
  .isArray()
  .withMessage("words must be an array")
  .custom((words) => {
    if (!Array.isArray(words) || words.length === 0) {
      return true;
    }

    let previousEnd = 0;

    for (let index = 0; index < words.length; index += 1) {
      const word = words[index];

      if (!word || typeof word !== "object") {
        throw new Error(`words[${index}] must be an object`);
      }

      /*
       * Position must be sequential:
       *
       * 1,2,3,4...
       */
      if (Number(word.position) !== index + 1) {
        throw new Error(`words[${index}].position must be ${index + 1}`);
      }

      if (typeof word.text !== "string" || !word.text.trim()) {
        throw new Error(`words[${index}].text is required`);
      }

      const startTime = Number(word.startTime);

      const endTime = Number(word.endTime);

      if (!Number.isFinite(startTime) || startTime < 0) {
        throw new Error(
          `words[${index}].startTime must be a non-negative number`,
        );
      }

      if (!Number.isFinite(endTime) || endTime < 0) {
        throw new Error(
          `words[${index}].endTime must be a non-negative number`,
        );
      }

      if (endTime <= startTime) {
        throw new Error(
          `words[${index}].endTime must be greater than startTime`,
        );
      }

      /*
       * Word timings must not overlap.
       */
      if (index > 0 && startTime < previousEnd) {
        throw new Error(`words[${index}] timing overlaps the previous word`);
      }

      previousEnd = endTime;
    }

    return true;
  });

/*
|--------------------------------------------------------------------------
| Ayah Create
|--------------------------------------------------------------------------
*/

const ayahCreate = [
  objectId("surahId", {
    required: true,
  }),

  integerField("ayahNumber", {
    min: 1,
    max: 286,
    required: true,
  }),

  requiredString("arabicText", {
    max: 5000,
  }),

  optionalString("translation", {
    max: 5000,
  }),

  optionalString("transliteration", {
    max: 5000,
  }),

  numberField("startTime", {
    min: 0,
    required: true,
  }),

  numberField("endTime", {
    min: 0,
    required: true,
  }),

  body("endTime").custom((endTime, { req }) => {
    const startTime = Number(req.body.startTime);

    const end = Number(endTime);

    if (
      Number.isFinite(startTime) &&
      Number.isFinite(end) &&
      end <= startTime
    ) {
      throw new Error("endTime must be greater than startTime");
    }

    return true;
  }),

  wordTimingValidation,

  body("status")
    .optional({
      nullable: true,
      checkFalsy: true,
    })
    .customSanitizer((value) => {
      if (value === undefined || value === null || value === "") {
        return value;
      }

      return String(value).trim().toLowerCase();
    })
    .isIn(QURAN_STATUS_VALUES)
    .withMessage(`status must be one of: ${QURAN_STATUS_VALUES.join(", ")}`),
];

/*
|--------------------------------------------------------------------------
| Ayah Update
|--------------------------------------------------------------------------
*/

const ayahUpdate = [
  integerField("ayahNumber", {
    min: 1,
    max: 286,
  }),

  optionalString("arabicText", {
    max: 5000,
  }),

  optionalString("translation", {
    max: 5000,
  }),

  optionalString("transliteration", {
    max: 5000,
  }),

  numberField("startTime", {
    min: 0,
  }),

  numberField("endTime", {
    min: 0,
  }),

  body("endTime").custom((endTime, { req }) => {
    if (endTime === undefined || endTime === null || endTime === "") {
      return true;
    }

    const startTime = Number(req.body.startTime);

    const end = Number(endTime);

    /*
     * Only compare when both values
     * are present.
     */
    if (
      Number.isFinite(startTime) &&
      Number.isFinite(end) &&
      end <= startTime
    ) {
      throw new Error("endTime must be greater than startTime");
    }

    return true;
  }),

  wordTimingValidation,

  body("status")
    .optional({
      nullable: true,
      checkFalsy: true,
    })
    .customSanitizer((value) => {
      if (value === undefined || value === null || value === "") {
        return value;
      }

      return String(value).trim().toLowerCase();
    })
    .isIn(QURAN_STATUS_VALUES)
    .withMessage(`status must be one of: ${QURAN_STATUS_VALUES.join(", ")}`),
];

/*
|--------------------------------------------------------------------------
| Public Surah ID
|--------------------------------------------------------------------------
|
| IMPORTANT:
|
| Public Quran URLs use:
|
| /quran/surahs/1
| /quran/surahs/2
| /quran/surahs/114
|
| They DO NOT use Mongo ObjectId.
|
*/

const surahIdParam = [
  param("id")
    .notEmpty()
    .withMessage("Surah number is required")
    .isInt({
      min: 1,
      max: 114,
    })
    .withMessage("Surah number must be between 1 and 114"),
];

/*
|--------------------------------------------------------------------------
| Ayah ID
|--------------------------------------------------------------------------
|
| Admin/internal Ayah routes use MongoDB ObjectId.
|
*/

const ayahIdParam = [
  param("id")
    .notEmpty()
    .withMessage("Ayah ID is required")
    .custom((value) => {
      if (!mongoose.Types.ObjectId.isValid(String(value))) {
        throw new Error("Ayah ID must be a valid MongoDB ObjectId");
      }

      return true;
    }),
];

/*
|--------------------------------------------------------------------------
| Surah List
|--------------------------------------------------------------------------
*/

const surahList = [
  query("page")
    .optional()
    .isInt({
      min: 1,
    })
    .withMessage("page must be a positive integer"),

  query("limit")
    .optional()
    .isInt({
      min: 1,
      max: 114,
    })
    .withMessage("limit must be between 1 and 114"),

  query("q")
    .optional({
      nullable: true,
      checkFalsy: true,
    })
    .isString()
    .withMessage("q must be a string")
    .isLength({
      max: 200,
    })
    .withMessage("q must not exceed 200 characters"),

  query("status")
    .optional({
      nullable: true,
      checkFalsy: true,
    })
    .customSanitizer((value) => {
      if (value === undefined || value === null || value === "") {
        return value;
      }

      return String(value).trim().toLowerCase();
    })
    .isIn(QURAN_STATUS_VALUES)
    .withMessage(`status must be one of: ${QURAN_STATUS_VALUES.join(", ")}`),

  query("revelationType")
    .optional({
      nullable: true,
      checkFalsy: true,
    })
    .customSanitizer((value) => {
      if (value === undefined || value === null || value === "") {
        return value;
      }

      return String(value).trim().toLowerCase();
    })
    .isIn(REVELATION_TYPES)
    .withMessage(
      `revelationType must be one of: ${REVELATION_TYPES.join(", ")}`,
    ),

  query("sort")
    .optional({
      nullable: true,
      checkFalsy: true,
    })
    .isString()
    .withMessage("sort must be a string")
    .isLength({
      max: 100,
    }),
];

/*
|--------------------------------------------------------------------------
| Ayah List
|--------------------------------------------------------------------------
*/

const ayahList = [
  query("page")
    .optional()
    .isInt({
      min: 1,
    })
    .withMessage("page must be a positive integer"),

  query("limit")
    .optional()
    .isInt({
      min: 1,
      max: 100,
    })
    .withMessage("limit must be between 1 and 100"),

  query("q")
    .optional({
      nullable: true,
      checkFalsy: true,
    })
    .isString()
    .withMessage("q must be a string")
    .isLength({
      max: 200,
    })
    .withMessage("q must not exceed 200 characters"),

  query("status")
    .optional({
      nullable: true,
      checkFalsy: true,
    })
    .customSanitizer((value) => {
      if (value === undefined || value === null || value === "") {
        return value;
      }

      return String(value).trim().toLowerCase();
    })
    .isIn(QURAN_STATUS_VALUES)
    .withMessage(`status must be one of: ${QURAN_STATUS_VALUES.join(", ")}`),

  query("sort")
    .optional({
      nullable: true,
      checkFalsy: true,
    })
    .isString()
    .withMessage("sort must be a string")
    .isLength({
      max: 100,
    }),
];

/*
|--------------------------------------------------------------------------
| Exports
|--------------------------------------------------------------------------
*/

module.exports = {
  /*
   * PDF
   */
  pdfCreate,
  pdfUpdate,

  /*
   * Surah
   */
  surahCreate,
  surahUpdate,

  /*
   * Ayah
   */
  ayahCreate,
  ayahUpdate,

  /*
   * Params
   */
  surahIdParam,
  ayahIdParam,

  /*
   * Lists
   */
  surahList,
  ayahList,
};
