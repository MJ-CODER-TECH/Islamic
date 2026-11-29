'use strict';

const PERMISSIONS = Object.freeze({
  QURAN_READ: "quran.read",
  QURAN_CREATE: "quran.create",
  QURAN_UPDATE: "quran.update",
  QURAN_DELETE: "quran.delete",

  CONTENT_READ: "content.read",
  CONTENT_CREATE: "content.create",
  CONTENT_UPDATE: "content.update",
  CONTENT_DELETE: "content.delete",
  CONTENT_PUBLISH: "content.publish",

  LECTURES_READ: "lectures.read",
  LECTURES_CREATE: "lectures.create",
  LECTURES_UPDATE: "lectures.update",
  LECTURES_DELETE: "lectures.delete",

  NEWS_READ: "news.read",
  NEWS_CREATE: "news.create",
  NEWS_UPDATE: "news.update",
  NEWS_DELETE: "news.delete",
  NEWS_PUBLISH: "news.publish",

  EVENTS_READ: "events.read",
  EVENTS_CREATE: "events.create",
  EVENTS_UPDATE: "events.update",
  EVENTS_DELETE: "events.delete",
  EVENTS_PUBLISH: "events.publish",

  MEDIA_READ: "media.read",
  MEDIA_CREATE: "media.create",
  MEDIA_UPDATE: "media.update",
  MEDIA_DELETE: "media.delete",

  WEBSITE_READ: "website.read",
  WEBSITE_UPDATE: "website.update",

  APP_READ: "app.read",
  APP_UPDATE: "app.update",
  APP_NOTIFY: "app.notify",

  USERS_READ: "users.read",
  USERS_CREATE: "users.create",
  USERS_UPDATE: "users.update",
  USERS_DELETE: "users.delete",

  SETTINGS_READ: "settings.read",
  SETTINGS_UPDATE: "settings.update",

  LOGS_READ: "logs.read",

  // ----- Books -----
  BOOKS_READ: "books.read",
  BOOKS_CREATE: "books.create",
  BOOKS_UPDATE: "books.update",
  BOOKS_DELETE: "books.delete",
  BOOKS_PUBLISH: "books.publish",

  BOOK_CATEGORIES_READ: "bookCategories.read",
  BOOK_CATEGORIES_CREATE: "bookCategories.create",
  BOOK_CATEGORIES_UPDATE: "bookCategories.update",
  BOOK_CATEGORIES_DELETE: "bookCategories.delete",

  BOOKS_UPLOAD: "books.upload",
  BOOKS_CHAPTERS_MANAGE: "books.chapters.manage",
  BOOKS_AUDIO_MANAGE: "books.audio.manage",
});

const ALL_PERMISSIONS = Object.freeze(Object.values(PERMISSIONS));

module.exports = { PERMISSIONS, ALL_PERMISSIONS };
