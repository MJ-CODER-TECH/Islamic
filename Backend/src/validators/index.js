"use strict";

module.exports = {
  common: require("./common.validators"),
  auth: require("./auth.validators"),
  adminUser: require("./adminUser.validators"),
  quran: require("./quran.validators"),

  ...require("./content.validators"),

  // Books Library
  book: require("./book.validators"),
  bookCategory: require("./bookCategory.validators"),
  bookChapter: require("./bookChapter.validators"),
  bookAudio: require("./bookAudio.validators"),
  
  app: require("./app.validators"),
};
