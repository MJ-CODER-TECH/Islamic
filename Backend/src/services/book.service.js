"use strict";

const CrudService = require("./crud.service");
const uploadService = require("./upload.service");
const storageService = require("./storage/StorageService");
const ApiError = require("../utils/ApiError");

const { LANGUAGE_CODES } = require("../constants/statuses");
const { MODULES } = require("../constants/audit");

const { bookRepository } = require("../repositories/book.repositories");
const {
  bookCategoryRepository,
} = require("../repositories/bookCategory.repositories");
const {
  bookChapterRepository,
} = require("../repositories/bookChapter.repositories");
const {
  bookAudioRepository,
} = require("../repositories/bookAudio.repositories");

class BookService extends CrudService {
  constructor() {
    super({
      repository: bookRepository,
      moduleName: MODULES.BOOKS,
      resourceName: "Book",

      createFields: [
        "title",
        "slug",
        "subtitle",
        "author",
        "description",
        "language",
        "category",
        "totalPages",
        "isbn",
        "publisher",
        "publishedYear",
        "tags",
        "isFeatured",
        "sortOrder",
        "status",
        "publishedAt",
      ],

      updateFields: [
        "title",
        "slug",
        "subtitle",
        "author",
        "description",
        "language",
        "category",
        "totalPages",
        "isbn",
        "publisher",
        "publishedYear",
        "tags",
        "isFeatured",
        "sortOrder",
        "status",
        "publishedAt",
      ],

      textFields: [
        "title",
        "subtitle",
        "author",
        "description",
        "publisher",
        "isbn",
      ],

      hasSlug: true,
      slugSource: "title",
      publishable: true,
      publicFilter: { status: "published" },
      search: { mode: "text" },

      sortFields: [
        "createdAt",
        "updatedAt",
        "publishedAt",
        "title",
        "sortOrder",
      ],

      defaultSort: { sortOrder: 1, createdAt: -1 },
      publicDefaultSort: {
        sortOrder: 1,
        publishedAt: -1,
      },

      labelField: "title",
    });
  }

  async validateCategory(categoryId) {
    if (!categoryId) return;

    const category = await bookCategoryRepository.findActiveById(categoryId);

    if (!category) {
      throw ApiError.badRequest(
        "Selected book category does not exist or is inactive",
      );
    }
  }

  async beforeCreate(data) {
    if (data.language && !LANGUAGE_CODES.includes(data.language)) {
      throw ApiError.badRequest("Invalid book language");
    }

    await this.validateCategory(data.category);

    return data;
  }

  async beforeUpdate(book, data) {
    if (data.language && !LANGUAGE_CODES.includes(data.language)) {
      throw ApiError.badRequest("Invalid book language");
    }

    if (Object.prototype.hasOwnProperty.call(data, "category")) {
      await this.validateCategory(data.category);
    }

    return data;
  }

  async beforeRemove(book, admin, ctx) {
    // Find audio records before deleting them.
    const audioFiles = await bookAudioRepository.find({
      book: book._id,
    });

    // Delete actual audio files from storage.
    for (const audio of audioFiles) {
      if (!audio.storageKey) continue;

      try {
        await storageService.delete(audio.storageKey);
      } catch (error) {
        // Storage cleanup failure should not block database cleanup.
      }
    }

    // Delete related audio and chapter records.
    await bookAudioRepository.deleteByBook(book._id);
    await bookChapterRepository.deleteByBook(book._id);

    // Delete book cover and PDF from storage.
    for (const asset of [book.cover, book.pdf]) {
      if (!asset?.storageKey) continue;

      try {
        await storageService.delete(asset.storageKey);
      } catch (error) {
        // Storage cleanup failure should not block book deletion.
      }
    }
  }

  async uploadAsset(bookId, file, kind, admin, ctx) {
    if (!file) {
      throw ApiError.badRequest("Please select a file");
    }

    if (!["image", "pdf"].includes(kind)) {
      throw ApiError.badRequest("Invalid book asset type");
    }

    const book = await bookRepository.findById(bookId);

    if (!book) {
      throw ApiError.notFound("Book not found");
    }

    // Upload new file to storage.
    const uploaded = await uploadService.process(file, kind, admin, ctx);

    const asset = {
      url: uploaded.url,
      storageKey: uploaded.key,
      storageProvider: uploaded.provider,
      mimeType: uploaded.mimeType,
      size: uploaded.size,
    };

    const oldAsset = kind === "image" ? book.cover : book.pdf;

    // Update book asset.
    if (kind === "image") {
      book.cover = asset;
    } else {
      book.pdf = asset;
    }

    if (admin?._id) {
      book.updatedBy = admin._id;
    }

    // Save database record.
    try {
      await bookRepository.save(book);
    } catch (error) {
      // Remove newly uploaded file if database save fails.
      if (uploaded.key) {
        try {
          await storageService.delete(uploaded.key);
        } catch (cleanupError) {
          // Preserve original database error.
        }
      }

      throw error;
    }

    // Remove old file only after successful database save.
    if (oldAsset?.storageKey && oldAsset.storageKey !== uploaded.key) {
      try {
        await storageService.delete(oldAsset.storageKey);
      } catch (error) {
        // New asset is already saved.
      }
    }

    return { book, asset };
  }

  async uploadCover(bookId, file, admin, ctx) {
    return this.uploadAsset(bookId, file, "image", admin, ctx);
  }

  async uploadPdf(bookId, file, admin, ctx) {
    return this.uploadAsset(bookId, file, "pdf", admin, ctx);
  }

  async getPublicBook(slug) {
    const book = await bookRepository.findPublishedBySlug(slug, {
      populate: [
        {
          path: "category",
          select: "name slug",
        },
      ],
    });

    if (!book) {
      throw ApiError.notFound("Book not found");
    }

    return book;
  }

  async getFeaturedBooks(options = {}) {
    return bookRepository.findFeatured(options);
  }

  async getPublicBooksByCategory(categoryId, options = {}) {
    return bookRepository.findByCategory(categoryId, options);
  }

  async getPublicBooksByLanguage(language, options = {}) {
    if (!LANGUAGE_CODES.includes(language)) {
      throw ApiError.badRequest("Invalid book language");
    }

    return bookRepository.findByLanguage(language, options);
  }
}

module.exports = new BookService();
