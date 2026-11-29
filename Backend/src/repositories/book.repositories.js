"use strict";

const BaseRepository = require("./base.repository");
const { Book } = require("../models");

class BookRepository extends BaseRepository {
  constructor() {
    super(Book);
  }

  findBySlug(slug, options = {}) {
    return this.findOne({ slug }, options);
  }

  findPublishedBySlug(slug, options = {}) {
    return this.findOne({ slug, status: "published" }, options);
  }

  findPublished(filter = {}, options = {}) {
    return this.find({ ...filter, status: "published" }, options);
  }

  findFeatured({ language, limit = 10 } = {}) {
    const filter = {
      status: "published",
      isFeatured: true,
    };

    if (language) filter.language = language;

    return this.find(filter, {
      sort: { sortOrder: 1, publishedAt: -1 },
      limit,
    });
  }

  findByLanguage(language, options = {}) {
    return this.findPublished({ language }, options);
  }

  findByCategory(category, options = {}) {
    return this.findPublished({ category }, options);
  }

  async incrementChapterCount(bookId, amount = 1, { session } = {}) {
    return this.updateById(
      bookId,
      { $inc: { totalChapters: amount } },
      { session },
    );
  }
}

module.exports = {
  bookRepository: new BookRepository(),
};
