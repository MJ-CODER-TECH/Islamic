"use strict";

const CrudService = require("./crud.service");
const ApiError = require("../utils/ApiError");
const { MODULES } = require("../constants/audit");

const {
  bookCategoryRepository,
} = require("../repositories/bookCategory.repositories");
const { bookRepository } = require("../repositories/book.repositories");

class BookCategoryService extends CrudService {
  constructor() {
    super({
      repository: bookCategoryRepository,
      moduleName: MODULES.BOOKS,
      resourceName: "Book Category",

      createFields: [
        "name",
        "slug",
        "description",
        "image",
        "sortOrder",
        "isActive",
      ],

      updateFields: [
        "name",
        "slug",
        "description",
        "image",
        "sortOrder",
        "isActive",
      ],

      textFields: ["name", "description"],

      hasSlug: true,
      slugSource: "name",
      publishable: false,
      publicFilter: { isActive: true },

      adminPopulate: [
        { path: "createdBy", select: "name email" },
        { path: "updatedBy", select: "name email" },
      ],

      sortFields: ["createdAt", "updatedAt", "name", "sortOrder"],

      defaultSort: { sortOrder: 1, name: 1 },
      publicDefaultSort: { sortOrder: 1, name: 1 },
      labelField: "name",
    });
  }

  async beforeCreate(data) {
    if (data.name) {
      data.name = data.name.trim();
    }

    return data;
  }

  async beforeUpdate(data) {
    if (data.name) {
      data.name = data.name.trim();
    }

    return data;
  }

  async beforeRemove(category) {
    const hasBooks = await bookRepository.exists({
      category: category._id,
    });

    if (hasBooks) {
      throw ApiError.badRequest(
        "Cannot delete this category because books are assigned to it",
      );
    }
  }

  async getActiveCategories() {
    return bookCategoryRepository.findActive();
  }

  async getActiveCategoryBySlug(slug) {
    const category = await bookCategoryRepository.findOne({
      slug,
      isActive: true,
    });

    if (!category) {
      throw ApiError.badRequest("Category not found");
    }

    return category;
  }
}

module.exports = new BookCategoryService();
