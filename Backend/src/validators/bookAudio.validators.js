"use strict";

const {
  objectId,
  str,
  richText,
  url,
  int,
  enumField,
  isoDate,
  listQuery,
} = require("./common.validators");

const { CONTENT_STATUS_VALUES } = require("../constants/statuses");

const audioFields = (required) => [
  objectId("book", { required }),

  objectId("chapter"),

  str("title", {
    required,
    max: 250,
  }),

  richText("description", {
    max: 1000,
  }),

  url("url", { required }),

  str("storageKey", {
    max: 512,
  }),

  str("storageProvider", {
    max: 32,
  }),

  str("mimeType", {
    max: 100,
  }),

  int("size", {
    min: 0,
    max: Number.MAX_SAFE_INTEGER,
  }),

  int("duration", {
    min: 0,
    max: 100000000,
  }),

  int("trackNumber", {
    min: 1,
    max: 100000,
  }),

  int("sortOrder", {
    min: 0,
    max: 1000000,
  }),

  enumField("status", CONTENT_STATUS_VALUES),

  isoDate("publishedAt"),
];

module.exports = {
  list: listQuery(["book", "chapter", "status"]),

  create: audioFields(true),

  update: audioFields(false),
};
