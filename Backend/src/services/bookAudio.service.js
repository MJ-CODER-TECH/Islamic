"use strict";

const CrudService = require("./crud.service");
const uploadService = require("./upload.service");
const storageService = require("./storage/StorageService");
const ApiError = require("../utils/ApiError");
const { MODULES } = require("../constants/audit");

const { bookRepository } = require("../repositories/book.repositories");
const {
  bookChapterRepository,
} = require("../repositories/bookChapter.repositories");
const {
  bookAudioRepository,
} = require("../repositories/bookAudio.repositories");

class BookAudioService extends CrudService {
  constructor() {
    super({
      repository: bookAudioRepository,
      moduleName: MODULES.BOOKS,
      resourceName: "Book Audio",

      createFields: [
        "book",
        "chapter",
        "title",
        "description",
        "url",
        "storageKey",
        "storageProvider",
        "mimeType",
        "size",
        "duration",
        "trackNumber",
        "sortOrder",
        "status",
        "publishedAt",
      ],

      updateFields: [
        "chapter",
        "title",
        "description",
        "url",
        "duration",
        "trackNumber",
        "sortOrder",
        "status",
        "publishedAt",
      ],

      textFields: ["title", "description"],

      hasSlug: false,
      publishable: true,
      publicFilter: { status: "published" },

      sortFields: [
        "createdAt",
        "updatedAt",
        "trackNumber",
        "sortOrder",
        "title",
      ],

      defaultSort: { sortOrder: 1, trackNumber: 1 },
      publicDefaultSort: { sortOrder: 1, trackNumber: 1 },
      labelField: "title",
    });
  }

  async validateRelations(bookId, chapterId) {
    const book = await bookRepository.findById(bookId);

    if (!book) {
      throw ApiError.badRequest("Book not found");
    }

    if (chapterId) {
      const chapter = await bookChapterRepository.findByBookAndId(
        bookId,
        chapterId,
      );

      if (!chapter) {
        throw ApiError.badRequest(
          "Selected chapter does not belong to this book",
        );
      }
    }
  }

  async beforeCreate(data) {
    await this.validateRelations(data.book, data.chapter);
    return data;
  }

  async beforeUpdate(data, audio) {
    const chapterId = Object.prototype.hasOwnProperty.call(data, "chapter")
      ? data.chapter
      : audio.chapter;

    await this.validateRelations(audio.book, chapterId);

    return data;
  }

  async uploadFile(audioId, file, admin, ctx) {
    if (!file) {
      throw ApiError.badRequest("Please select an audio file");
    }

    const audio = await bookAudioRepository.findById(audioId);

    if (!audio) {
      throw ApiError.badRequest("Audio record not found");
    }

    const uploaded = await uploadService.process(file, "audio", admin, ctx);

    const oldKey = audio.storageKey;

    audio.url = uploaded.url;
    audio.storageKey = uploaded.key;
    audio.storageProvider = uploaded.provider;
    audio.mimeType = uploaded.mimeType;
    audio.size = uploaded.size;

    if (admin?._id) {
      audio.updatedBy = admin._id;
    }

    await bookAudioRepository.save(audio);

    if (oldKey && oldKey !== uploaded.key) {
      try {
        await storageService.delete(oldKey);
      } catch (error) {
        // New audio remains saved.
      }
    }

    return audio;
  }

  async listByBook(bookId, { publicOnly = false } = {}) {
    const book = await bookRepository.findById(bookId);

    if (!book || (publicOnly && book.status !== "published")) {
      throw ApiError.badRequest("Book not found");
    }

    return publicOnly
      ? bookAudioRepository.findPublishedByBook(bookId)
      : bookAudioRepository.findByBook(bookId);
  }

  async listByChapter(chapterId, { publicOnly = false } = {}) {
    const chapter = await bookChapterRepository.findById(chapterId);

    if (!chapter || (publicOnly && !chapter.isPublished)) {
      throw ApiError.badRequest("Chapter not found");
    }

    const book = await bookRepository.findById(chapter.book);

    if (!book || (publicOnly && book.status !== "published")) {
      throw ApiError.badRequest("Book not found");
    }

    return publicOnly
      ? bookAudioRepository.findPublishedByChapter(chapterId)
      : bookAudioRepository.findByChapter(chapterId);
  }
}

module.exports = new BookAudioService();
