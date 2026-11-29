"use strict";

const validate = require("../../middlewares/validate.middleware");
const { requirePermission } = require("../../middlewares/auth.middleware");
const createCrudRouter = require("../crudRouter");
const { admin: c } = require("../../controllers");
const validators = require("../../validators");
const { PERMISSIONS: P } = require("../../constants/permissions");
const { idParam } = require("../../validators/common.validators");
const { uploadSingle } = require("../../middlewares/upload.middleware");

// ==========================================
// BOOKS
// ==========================================

const books = createCrudRouter({
  controller: c.books,
  validators: validators.book,
  permissions: {
    read: P.BOOKS_READ,
    create: P.BOOKS_CREATE,
    update: P.BOOKS_UPDATE,
    delete: P.BOOKS_DELETE,
    publish: P.BOOKS_PUBLISH,
  },

  extend: (router) => {
    // Upload Book Cover
    router.post(
      "/:id/cover",
      requirePermission(P.BOOKS_UPLOAD),
      validate(idParam()),
      (req, res, next) => {
        req.params.kind = "image";
        next();
      },
      uploadSingle("file"),
      c.books.uploadCover,
    );

    // Upload Book PDF
    router.post(
      "/:id/pdf",
      requirePermission(P.BOOKS_UPLOAD),
      validate(idParam()),
      (req, res, next) => {
        req.params.kind = "pdf";
        next();
      },
      uploadSingle("file"),
      c.books.uploadPdf,
    );

    // Upload Book Audio
    router.post(
      "/:id/audio",
      requirePermission(P.BOOKS_AUDIO_MANAGE),
      validate(idParam()),
      (req, res, next) => {
        req.params.kind = "audio";
        next();
      },
      uploadSingle("file"),
      c.uploadBookAudio,
    );
  },
});

// ==========================================
// BOOK CATEGORIES
// ==========================================

const categories = createCrudRouter({
  controller: c.bookCategories,
  validators: validators.bookCategory,
  publishable: false,
  permissions: {
    read: P.BOOK_CATEGORIES_READ,
    create: P.BOOK_CATEGORIES_CREATE,
    update: P.BOOK_CATEGORIES_UPDATE,
    delete: P.BOOK_CATEGORIES_DELETE,
  },
});

// ==========================================
// BOOK CHAPTERS
// ==========================================

const chapters = createCrudRouter({
  controller: c.bookChapters,
  validators: validators.bookChapter,
  publishable: false,
  permissions: {
    read: P.BOOKS_READ,
    create: P.BOOKS_CHAPTERS_MANAGE,
    update: P.BOOKS_CHAPTERS_MANAGE,
    delete: P.BOOKS_CHAPTERS_MANAGE,
  },
});

// ==========================================
// BOOK AUDIO
// ==========================================

const audio = createCrudRouter({
  controller: c.bookAudio,
  validators: validators.bookAudio,
  permissions: {
    read: P.BOOKS_READ,
    create: P.BOOKS_AUDIO_MANAGE,
    update: P.BOOKS_AUDIO_MANAGE,
    delete: P.BOOKS_AUDIO_MANAGE,
    publish: P.BOOKS_AUDIO_MANAGE,
  },
});

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  books,
  categories,
  chapters,
  audio,
};
