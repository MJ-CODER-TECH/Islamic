"use strict";

const content = require("./content.controllers");
const books = require("./book.controllers");

module.exports = {
  authController: require("./auth.controller"),
  adminUserController: require("./adminUser.controller"),
  quranController: require("./quran.controller"),

  ...require("./platform.controllers"),

  admin: {
    ...content.admin,
    books: books.admin.books,
    bookCategories: books.admin.categories,
    bookChapters: books.admin.chapters,
    bookAudio: books.admin.audio,
    uploadBookAudio: books.admin.uploadAudio,
  },

  pub: {
    ...content.pub,
    books: books.pub.books,
    bookCategories: books.pub.categories,
    bookChapters: books.pub.chapters,
    bookAudio: books.pub.audio,
  },
};
