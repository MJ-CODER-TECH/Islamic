"use strict";

const BaseRepository = require("./base.repository");
const { BookAudio } = require("../models");

class BookAudioRepository extends BaseRepository {
  constructor() {
    super(BookAudio);
  }

  findByBook(bookId, options = {}) {
    return this.find(
      { book: bookId },
      {
        sort: { sortOrder: 1, trackNumber: 1 },
        ...options,
      },
    );
  }

  findPublishedByBook(bookId, options = {}) {
    return this.find(
      {
        book: bookId,
        status: "published",
      },
      {
        sort: { sortOrder: 1, trackNumber: 1 },
        ...options,
      },
    );
  }

  findByChapter(chapterId, options = {}) {
    return this.find(
      { chapter: chapterId },
      {
        sort: { sortOrder: 1, trackNumber: 1 },
        ...options,
      },
    );
  }

  findPublishedByChapter(chapterId, options = {}) {
    return this.find(
      {
        chapter: chapterId,
        status: "published",
      },
      {
        sort: { sortOrder: 1, trackNumber: 1 },
        ...options,
      },
    );
  }

  deleteByBook(bookId, { session } = {}) {
    return this.deleteMany({ book: bookId }, { session });
  }

  deleteByChapter(chapterId, { session } = {}) {
    return this.deleteMany({ chapter: chapterId }, { session });
  }
}

module.exports = {
  bookAudioRepository: new BookAudioRepository(),
};
