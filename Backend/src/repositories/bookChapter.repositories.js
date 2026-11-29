"use strict";

const BaseRepository = require("./base.repository");
const { BookChapter } = require("../models");

class BookChapterRepository extends BaseRepository {
  constructor() {
    super(BookChapter);
  }

  findByBook(bookId, options = {}) {
    return this.find(
      { book: bookId },
      {
        sort: { sortOrder: 1, chapterNumber: 1 },
        ...options,
      },
    );
  }

  findPublishedByBook(bookId, options = {}) {
    return this.find(
      {
        book: bookId,
        isPublished: true,
      },
      {
        sort: { sortOrder: 1, chapterNumber: 1 },
        ...options,
      },
    );
  }

  findByBookAndNumber(bookId, chapterNumber, options = {}) {
    return this.findOne({ book: bookId, chapterNumber }, options);
  }

  findByBookAndId(bookId, chapterId, options = {}) {
    return this.findOne({ _id: chapterId, book: bookId }, options);
  }

  async getNextChapterNumber(bookId) {
    const chapter = await this.findOne(
      { book: bookId },
      { sort: { chapterNumber: -1 }, select: "chapterNumber" },
    );

    return chapter ? chapter.chapterNumber + 1 : 1;
  }

  deleteByBook(bookId, { session } = {}) {
    return this.deleteMany({ book: bookId }, { session });
  }
}

module.exports = {
  bookChapterRepository: new BookChapterRepository(),
};
