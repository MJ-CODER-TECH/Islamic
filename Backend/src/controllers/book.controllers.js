"use strict";

const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/apiResponse");
const requestContext = require("../utils/requestContext");

const {
  createCrudController,
  createPublicController,
} = require("./crud.controller");

const services = require("../services");

// ==========================================
// ADMIN CONTROLLERS
// ==========================================

const admin = {
  books: {
    ...createCrudController(services.bookService),

    uploadCover: asyncHandler(async (req, res) => {
      const result = await services.bookService.uploadCover(
        req.params.id,
        req.file,
        req.admin,
        requestContext(req),
      );

      return sendSuccess(res, {
        message: "Book cover uploaded successfully",
        data: result,
      });
    }),

    uploadPdf: asyncHandler(async (req, res) => {
      const result = await services.bookService.uploadPdf(
        req.params.id,
        req.file,
        req.admin,
        requestContext(req),
      );

      return sendSuccess(res, {
        message: "Book PDF uploaded successfully",
        data: result,
      });
    }),
  },

  categories: createCrudController(services.bookCategoryService),

  chapters: createCrudController(services.bookChapterService),

  audio: createCrudController(services.bookAudioService),

  uploadAudio: asyncHandler(async (req, res) => {
    const audio = await services.bookAudioService.uploadFile(
      req.params.id,
      req.file,
      req.admin,
      requestContext(req),
    );

    return sendSuccess(res, {
      message: "Book audio uploaded successfully",
      data: audio,
    });
  }),
};

// ==========================================
// PUBLIC CONTROLLERS
// ==========================================

const pub = {
  books: {
    ...createPublicController(services.bookService),

    featured: asyncHandler(async (req, res) => {
      const items = await services.bookService.getFeaturedBooks({
        language: req.query.language,
        limit: Number(req.query.limit) || 10,
      });

      return sendSuccess(res, { data: items });
    }),

    bySlug: asyncHandler(async (req, res) => {
      const book = await services.bookService.getPublicBook(req.params.slug);

      return sendSuccess(res, { data: book });
    }),

    byCategory: asyncHandler(async (req, res) => {
      const { items, meta } = await services.bookService.list(req.query, {
        publicOnly: true,
        extraFilter: { category: req.params.categoryId },
      });

      return sendSuccess(res, { data: items, meta });
    }),

    byLanguage: asyncHandler(async (req, res) => {
      const { items, meta } = await services.bookService.list(req.query, {
        publicOnly: true,
        extraFilter: { language: req.params.language },
      });

      return sendSuccess(res, { data: items, meta });
    }),
  },

  categories: {
    list: asyncHandler(async (req, res) => {
      const categories =
        await services.bookCategoryService.getActiveCategories();

      return sendSuccess(res, { data: categories });
    }),

    bySlug: asyncHandler(async (req, res) => {
      const category =
        await services.bookCategoryService.getActiveCategoryBySlug(
          req.params.slug,
        );

      return sendSuccess(res, { data: category });
    }),
  },

  chapters: {
    listByBook: asyncHandler(async (req, res) => {
      const chapters = await services.bookChapterService.listByBook(
        req.params.bookId,
        { publicOnly: true },
      );

      return sendSuccess(res, { data: chapters });
    }),

    getById: asyncHandler(async (req, res) => {
      const chapter = await services.bookChapterService.getChapter(
        req.params.bookId,
        req.params.chapterId,
        { publicOnly: true },
      );

      return sendSuccess(res, { data: chapter });
    }),
  },

  audio: {
    listByBook: asyncHandler(async (req, res) => {
      const audios = await services.bookAudioService.listByBook(
        req.params.bookId,
        { publicOnly: true },
      );

      return sendSuccess(res, { data: audios });
    }),

    listByChapter: asyncHandler(async (req, res) => {
      const audios = await services.bookAudioService.listByChapter(
        req.params.chapterId,
        { publicOnly: true },
      );

      return sendSuccess(res, { data: audios });
    }),
  },
};

module.exports = { admin, pub };
