"use strict";

const {
  str,
  richText,
  enumField,
  bool,
  int,
  isoDate,
  tags,
  listQuery,
  objectId,
} = require("./common.validators");

const {
  CONTENT_STATUS_VALUES,
  LANGUAGE_CODES,
} = require("../constants/statuses");

const slug = () =>
  str("slug", { max: 140 })
    .matches(/^[a-z0-9-]*$/i)
    .withMessage("slug may only contain letters, numbers and dashes");

const bookFields = (required) => [
  str("title", { required, max: 200 }),
  slug(),
  str("subtitle", { max: 300 }),
  str("author", { max: 150 }),
  richText("description", { max: 20000 }),

  enumField("language", LANGUAGE_CODES, { required }),

  objectId("category", { required }),

  str("isbn", { max: 30 }),
  str("publisher", { max: 200 }),

  int("publishedYear", { min: 1000, max: 2100 }),
  int("totalPages", { min: 0, max: 100000 }),
  int("totalChapters", { min: 0, max: 10000 }),

  bool("isFeatured"),

  int("sortOrder", { min: 0, max: 100000 }),

  ...tags(),

  enumField("status", CONTENT_STATUS_VALUES),
  isoDate("publishedAt"),
];

module.exports = {
  list: listQuery([
    "status",
    "category",
    "language",
    "author",
    "publisher",
    "isFeatured",
    "tag",
  ]),

  create: bookFields(true),
  update: bookFields(false),
};
