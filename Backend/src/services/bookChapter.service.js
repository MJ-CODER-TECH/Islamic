"use strict";

const CrudService = require("./crud.service");
const ApiError = require("../utils/ApiError");
const { MODULES } = require("../constants/audit");

const { bookRepository } = require("../repositories/book.repositories");
const {
  bookChapterRepository,
} = require("../repositories/bookChapter.repositories");
const {
  bookAudioRepository,
} = require("../repositories/bookAudio.repositories");

class BookChapterService extends CrudService {
  constructor() {
    super({
      repository: bookChapterRepository,
      moduleName: MODULES.BOOKS,
      resourceName: "Book Chapter",

      createFields: [
        "book",
        "chapterNumber",
        "title",
        "description",
        "pageStart",
        "pageEnd",
        "isFree",
        "isPublished",
        "sortOrder",
      ],

      updateFields: [
        "chapterNumber",
        "title",
        "description",
        "pageStart",
        "pageEnd",
        "isFree",
        "isPublished",
        "sortOrder",
      ],

      textFields: ["title", "description"],

      hasSlug: false,
      publishable: false,
      publicFilter: { isPublished: true },
      adminPopulate: [],

      sortFields: [
        "createdAt",
        "updatedAt",
        "chapterNumber",
        "sortOrder",
        "title",
      ],

      defaultSort: { sortOrder: 1, chapterNumber: 1 },
      publicDefaultSort: { sortOrder: 1, chapterNumber: 1 },
      labelField: "title",
    });
  }

  async beforeCreate(data) {
    const book = await bookRepository.findById(data.book);

    if (!book) {
      throw ApiError.badRequest("Book not found");
    }

    if (!data.chapterNumber) {
      data.chapterNumber = await bookChapterRepository.getNextChapterNumber(
        data.book,
      );
    }

    const existing = await bookChapterRepository.findByBookAndNumber(
      data.book,
      data.chapterNumber,
    );

    if (existing) {
      throw ApiError.badRequest(
        "This chapter number already exists in this book",
      );
    }

    if (
      data.pageStart != null &&
      data.pageEnd != null &&
      data.pageEnd < data.pageStart
    ) {
      throw ApiError.badRequest("Page end cannot be less than page start");
    }

    return data;
  }

  async beforeUpdate(data, chapter) {
    if (
      data.chapterNumber != null &&
      data.chapterNumber !== chapter.chapterNumber
    ) {
      const existing = await bookChapterRepository.findByBookAndNumber(
        chapter.book,
        data.chapterNumber,
      );

      if (existing && String(existing._id) !== String(chapter._id)) {
        throw ApiError.badRequest(
          "This chapter number already exists in this book",
        );
      }
    }

    const pageStart = data.pageStart ?? chapter.pageStart;
    const pageEnd = data.pageEnd ?? chapter.pageEnd;

    if (pageStart != null && pageEnd != null && pageEnd < pageStart) {
      throw ApiError.badRequest("Page end cannot be less than page start");
    }

    return data;
  }

  async syncBookChapterCount(bookId) {
    const total = await bookChapterRepository.count({ book: bookId });

    await bookRepository.updateById(bookId, {
      $set: { totalChapters: total },
    });

    return total;
  }

  async create(input, admin, ctx) {
    const chapter = await super.create(input, admin, ctx);

    await this.syncBookChapterCount(chapter.book);

    return chapter;
  }

  async remove(id, admin, ctx) {
    const chapter = await bookChapterRepository.findById(id);

    if (!chapter) {
      throw ApiError.badRequest("Chapter not found");
    }

    await bookAudioRepository.deleteByChapter(chapter._id);

    const result = await super.remove(id, admin, ctx);

    await this.syncBookChapterCount(chapter.book);

    return result;
  }

  async listByBook(bookId, { publicOnly = false } = {}) {
    const book = await bookRepository.findById(bookId);

    if (!book || (publicOnly && book.status !== "published")) {
      throw ApiError.badRequest("Book not found");
    }

    return publicOnly
      ? bookChapterRepository.findPublishedByBook(bookId)
      : bookChapterRepository.findByBook(bookId);
  }

  async getChapter(bookId, chapterId, { publicOnly = false } = {}) {
    const book = await bookRepository.findById(bookId);

    if (!book || (publicOnly && book.status !== "published")) {
      throw ApiError.badRequest("Book not found");
    }

    const filter = {
      _id: chapterId,
      book: bookId,
    };

    if (publicOnly) {
      filter.isPublished = true;
    }

    const chapter = await bookChapterRepository.findOne(filter);

    if (!chapter) {
      throw ApiError.badRequest("Chapter not found");
    }

    return chapter;
  }
}

module.exports = new BookChapterService();
