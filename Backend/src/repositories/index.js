"use strict";

module.exports = {
  BaseRepository: require("./base.repository"),
  adminUserRepository: require("./adminUser.repository"),
  refreshTokenRepository: require("./refreshToken.repository"),
  auditLogRepository: require("./auditLog.repository"),
  ...require("./quran.repository"),
  ...require("./content.repositories"),
  ...require("./website.repository"),

  // Books Library
  ...require("./book.repositories"),
  ...require("./bookChapter.repositories"),
  ...require("./bookAudio.repositories"),
  ...require("./bookCategory.repositories"),
};
