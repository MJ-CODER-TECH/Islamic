"use strict";

const {
  objectId,
  str,
  richText,
  bool,
  int,
  listQuery,
} = require("./common.validators");

const chapterFields = (required) => [
  objectId("book", { required }),

  int("chapterNumber", {
    required,
    min: 1,
    max: 100000,
  }),

  str("title", {
    required,
    max: 250,
  }),

  richText("description", {
    max: 2000,
  }),

  int("pageStart", {
    min: 1,
    max: 1000000,
  }),

  int("pageEnd", {
    min: 1,
    max: 1000000,
  }),

  bool("isFree"),

  bool("isPublished"),

  int("sortOrder", {
    min: 0,
    max: 1000000,
  }),
];

module.exports = {
  list: listQuery(["book", "isPublished", "isFree"]),

  create: chapterFields(true),

  update: chapterFields(false),
};
