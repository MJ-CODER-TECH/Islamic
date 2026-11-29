"use strict";

module.exports = {
  tokenService: require("./token.service"),
  auditService: require("./audit.service"),
  emailService: require("./email.service"),
  storageService: require("./storage/StorageService"),
  uploadService: require("./upload.service"),
  pushNotificationService: require("./notification/NotificationService"),
  authService: require("./auth.service"),
  adminUserService: require("./adminUser.service"),
  contentService: require("./content.service"),
  lectureService: require("./lecture.service"),
  newsService: require("./news.service"),
  eventService: require("./event.service"),
  mediaService: require("./media.service"),
  announcementService: require("./announcement.service"),
  centerService: require("./center.service"),
  quranService: require("./quran.service"),
  websiteService: require("./website.service"),
  appSettingsService: require("./appSettings.service"),
  notificationService: require("./notification.service"),
  dashboardService: require("./dashboard.service"),

  // Books Library
  bookService: require("./book.service"),
  bookChapterService: require("./bookChapter.service"),
  bookAudioService: require("./bookAudio.service"),
  bookCategoryService: require("./bookCategory.service"),
};
