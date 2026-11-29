'use strict';

const express = require('express');
const validate = require('../middlewares/validate.middleware');
const { publicLimiter } = require('../middlewares/rateLimit.middleware');
const { appClientIdentifier } = require('../middlewares/request.middleware');
const controllers = require('../controllers');
const validators = require('../validators');
const { pagination, idParam, slugParam, queryString } = require('../validators/common.validators');
const { query } = require('express-validator');

const { pub } = controllers;

/**
 * Read-only routes shared by the public website (/public) and the mobile app (/app).
 * Only published data is ever returned; internal fields are stripped.
 */
const buildReadOnlyRouter = (channel) => {
  const router = express.Router();
  router.use(publicLimiter);
  if (channel === "app") router.use(appClientIdentifier);

  router.get("/content", validate(validators.content.list), pub.content.list);
  router.get("/content/:slug", validate(slugParam()), pub.content.getBySlug);

  router.get("/news", validate(validators.news.list), pub.news.list);
  router.get("/news/:slug", validate(slugParam()), pub.news.getBySlug);

  router.get("/lectures", validate(validators.lecture.list), pub.lectures.list);
  router.get("/lectures/:slug", validate(slugParam()), pub.lectures.getBySlug);

  router.get("/events", validate(validators.event.list), pub.events.list);
  router.get(
    "/events/upcoming",
    validate(validators.event.list),
    pub.events.upcoming,
  );
  router.get("/events/past", validate(validators.event.list), pub.events.past);
  router.get("/events/:slug", validate(slugParam()), pub.events.getBySlug);

  router.get("/media", validate(validators.media.list), pub.media.list);
  router.get("/media/:id", validate(idParam()), pub.media.getById);

  router.get(
    "/announcements",
    validate([query("limit").optional().isInt({ min: 1, max: 50 }).toInt()]),
    pub.announcements(channel),
  );

  router.get("/centers", validate(validators.center.list), pub.centers.list);
  router.get("/centers/:slug", validate(slugParam()), pub.centers.getBySlug);

  router.get(
    "/search",
    validate([
      queryString("q", { max: 100 }).notEmpty().withMessage("q is required"),
      query("limit").optional().isInt({ min: 1, max: 10 }).toInt(),
    ]),
    pub.search,
  );

  // Books Library
  router.get("/books/featured", pub.books.featured);

  router.get(
    "/books/category/:categoryId",
    validate([query("limit").optional().isInt({ min: 1, max: 50 }).toInt()]),
    pub.books.byCategory,
  );

  router.get(
    "/books/language/:language",
    validate([query("limit").optional().isInt({ min: 1, max: 50 }).toInt()]),
    pub.books.byLanguage,
  );

  router.get("/books", validate(validators.book.list), pub.books.list);

  router.get("/books/:slug", validate(slugParam()), pub.books.bySlug);

  router.get(
    "/book-categories",
    validate(validators.bookCategory.list),
    pub.bookCategories.list,
  );

  router.get(
    "/book-categories/:slug",
    validate(slugParam()),
    pub.bookCategories.bySlug,
  );

  router.get("/website", controllers.website.publicAll);
  router.get(
    "/website/:key",
    validate(validators.app.websiteKeyParam),
    controllers.website.publicGet,
  );
  return router;
};;

const publicRouter = buildReadOnlyRouter('website');

const appRouter = buildReadOnlyRouter('app');
appRouter.get('/settings', controllers.app.publicSettings);
appRouter.get('/home', controllers.app.home);

module.exports = { publicRouter, appRouter, pagination };
