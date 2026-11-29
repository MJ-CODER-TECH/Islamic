'use strict';

const { PERMISSIONS: P, ALL_PERMISSIONS } = require('./permissions');

const ROLES = Object.freeze({
  SUPER_ADMIN: 'super_admin',
  CONTENT_MANAGER: 'content_manager',
  EDITOR: 'editor',
  MEDIA_MANAGER: 'media_manager',
  EVENT_MANAGER: 'event_manager',
});

const ROLE_VALUES = Object.freeze(Object.values(ROLES));

const READ_ALL_CONTENT = [P.QURAN_READ, P.CONTENT_READ, P.LECTURES_READ, P.NEWS_READ, P.EVENTS_READ, P.MEDIA_READ, P.WEBSITE_READ, P.APP_READ];

const ROLE_PERMISSIONS = Object.freeze({
  [ROLES.SUPER_ADMIN]: ALL_PERMISSIONS,

  [ROLES.CONTENT_MANAGER]: Object.freeze([
    ...READ_ALL_CONTENT,
    P.QURAN_CREATE, P.QURAN_UPDATE, P.QURAN_DELETE,
    P.CONTENT_CREATE, P.CONTENT_UPDATE, P.CONTENT_DELETE, P.CONTENT_PUBLISH,
    P.LECTURES_CREATE, P.LECTURES_UPDATE, P.LECTURES_DELETE,
    P.NEWS_CREATE, P.NEWS_UPDATE, P.NEWS_DELETE, P.NEWS_PUBLISH,
    P.EVENTS_CREATE, P.EVENTS_UPDATE, P.EVENTS_DELETE, P.EVENTS_PUBLISH,
    P.MEDIA_CREATE, P.MEDIA_UPDATE,
    P.WEBSITE_UPDATE,
    P.APP_UPDATE, P.APP_NOTIFY,
    P.SETTINGS_READ,
  ]),

  [ROLES.EDITOR]: Object.freeze([
    ...READ_ALL_CONTENT,
    P.CONTENT_CREATE, P.CONTENT_UPDATE,
    P.LECTURES_CREATE, P.LECTURES_UPDATE,
    P.NEWS_CREATE, P.NEWS_UPDATE,
    P.EVENTS_CREATE, P.EVENTS_UPDATE,
    P.MEDIA_CREATE,
  ]),

  [ROLES.MEDIA_MANAGER]: Object.freeze([
    ...READ_ALL_CONTENT,
    P.MEDIA_CREATE, P.MEDIA_UPDATE, P.MEDIA_DELETE,
    P.LECTURES_CREATE, P.LECTURES_UPDATE,
  ]),

  [ROLES.EVENT_MANAGER]: Object.freeze([
    ...READ_ALL_CONTENT,
    P.EVENTS_CREATE, P.EVENTS_UPDATE, P.EVENTS_DELETE, P.EVENTS_PUBLISH,
    P.MEDIA_CREATE,
    P.APP_NOTIFY,
  ]),
});

/** Effective permissions = role defaults + explicitly granted extra permissions. */
const getEffectivePermissions = (role, extraPermissions = []) => {
  const base = ROLE_PERMISSIONS[role] || [];
  return [...new Set([...base, ...(Array.isArray(extraPermissions) ? extraPermissions : [])])];
};

module.exports = { ROLES, ROLE_VALUES, ROLE_PERMISSIONS, getEffectivePermissions };
