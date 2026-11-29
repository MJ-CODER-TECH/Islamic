"use strict";

const express = require("express");
const { requireAuth } = require("../../middlewares/auth.middleware");
const { adminLimiter } = require("../../middlewares/rateLimit.middleware");
const content = require("./content.routes");
const platform = require("./platform.routes");
const books = require("./books.routes");

const router = express.Router();

// Every admin route requires a valid access token;
// permissions are enforced per route.
router.use(adminLimiter, requireAuth);

router.use("/users", require("./users.routes"));
router.use("/quran", require("./quran.routes"));

router.use("/content", content.content);
router.use("/lectures", content.lectures);
router.use("/news", content.news);
router.use("/events", content.events);
router.use("/media", content.media);
router.use("/announcements", content.announcements);
router.use("/centers", content.centers);

// Books module
router.use("/books", books.books);
router.use("/book-categories", books.categories);
router.use("/book-chapters", books.chapters);
router.use("/book-audio", books.audio);

router.use("/website", platform.website);
router.use("/app", platform.app);
router.use("/notifications", platform.notifications);
router.use("/logs", platform.logs);
router.use("/uploads", platform.uploads);
router.use("/dashboard", platform.dashboard);

module.exports = router;
