"use strict";

const mongoose = require("mongoose");
const toJSONPlugin = require("./plugins/toJSON.plugin");

const { Schema } = mongoose;

const bookCategorySchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 150,
      unique: true,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    image: {
      type: String,
      trim: true,
      maxlength: 2048,
    },

    sortOrder: {
      type: Number,
      default: 0,
    },

    isActive: {
      type: Boolean,
      default: true,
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
  { timestamps: true },
);

bookCategorySchema.index({ isActive: 1, sortOrder: 1 });

bookCategorySchema.plugin(toJSONPlugin);

module.exports =
  mongoose.models.BookCategory ||
  mongoose.model("BookCategory", bookCategorySchema);
