"use strict";

const AUDIT_ACTIONS = Object.freeze({
  LOGIN: "login",
  LOGIN_FAILED: "login_failed",
  LOGOUT: "logout",
  TOKEN_REFRESH: "token_refresh",
  TOKEN_REUSE_DETECTED: "token_reuse_detected",
  PASSWORD_CHANGE: "password_change",
  PASSWORD_RESET_REQUEST: "password_reset_request",
  PASSWORD_RESET: "password_reset",
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  PUBLISH: "publish",
  UNPUBLISH: "unpublish",
  ARCHIVE: "archive",
  STATUS_CHANGE: "status_change",
  PERMISSION_CHANGE: "permission_change",
  SETTINGS_CHANGE: "settings_change",
  UPLOAD: "upload",
  NOTIFICATION_SEND: "notification_send",
});

const AUDIT_ACTION_VALUES = Object.freeze(Object.values(AUDIT_ACTIONS));

const MODULES = Object.freeze({
  AUTH: "auth",
  USERS: "users",
  QURAN: "quran",
  BOOKS: "books",
  CONTENT: "content",
  LECTURES: "lectures",
  NEWS: "news",
  EVENTS: "events",
  MEDIA: "media",
  ANNOUNCEMENTS: "announcements",
  CENTERS: "centers",
  WEBSITE: "website",
  APP: "app",
  NOTIFICATIONS: "notifications",
  SETTINGS: "settings",
  UPLOADS: "uploads",
});

const MODULE_VALUES = Object.freeze(Object.values(MODULES));

module.exports = {
  AUDIT_ACTIONS,
  AUDIT_ACTION_VALUES,
  MODULES,
  MODULE_VALUES,
};
