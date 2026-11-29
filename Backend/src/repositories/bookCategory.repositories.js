"use strict";

const BaseRepository = require("./base.repository");
const { BookCategory } = require("../models");

class BookCategoryRepository extends BaseRepository {
  constructor() {
    super(BookCategory);
  }

  findBySlug(slug, options = {}) {
    return this.findOne({ slug }, options);
  }

  findActive(options = {}) {
    return this.find(
      { isActive: true },
      {
        sort: { sortOrder: 1, name: 1 },
        ...options,
      },
    );
  }

  findActiveById(id, options = {}) {
    return this.findOne({ _id: id, isActive: true }, options);
  }

  async slugExists(slug, excludeId = null) {
    const filter = { slug };

    if (excludeId) {
      filter._id = { $ne: excludeId };
    }

    return Boolean(await this.exists(filter));
  }
}

module.exports = {
  bookCategoryRepository: new BookCategoryRepository(),
};
