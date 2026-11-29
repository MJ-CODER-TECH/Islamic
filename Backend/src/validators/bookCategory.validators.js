"use strict";

const {
  str,
  richText,
  url,
  bool,
  int,
  listQuery,
} = require("./common.validators");

// ----- Category fields -----

const slug = () =>
  str("slug", { max: 140 })
    .matches(/^[a-z0-9-]*$/i)
    .withMessage("slug may only contain letters, numbers and dashes");

const categoryFields = (required) => [
  str("name", {
    required,
    max: 150,
  }),

  slug(),

  richText("description", {
    max: 5000,
  }),

  url("image"),

  int("sortOrder", {
    min: 0,
    max: 100000,
  }),

  bool("isActive"),
];

// ----- Exports -----

module.exports = {
  list: listQuery(["isActive"]),

  create: categoryFields(true),

  update: categoryFields(false),
};
