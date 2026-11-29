'use strict';

const CONTENT_STATUS = Object.freeze({ DRAFT: 'draft', PUBLISHED: 'published', ARCHIVED: 'archived' });
const CONTENT_STATUS_VALUES = Object.freeze(Object.values(CONTENT_STATUS));

const EVENT_STATUS = Object.freeze({ DRAFT: 'draft', PUBLISHED: 'published', CANCELLED: 'cancelled', ARCHIVED: 'archived' });
const EVENT_STATUS_VALUES = Object.freeze(Object.values(EVENT_STATUS));

const ADMIN_STATUS = Object.freeze({ ACTIVE: 'active', SUSPENDED: 'suspended', DISABLED: 'disabled' });
const ADMIN_STATUS_VALUES = Object.freeze(Object.values(ADMIN_STATUS));

const CENTER_STATUS_VALUES = Object.freeze(['active', 'inactive']);

const QURAN_STATUS_VALUES = Object.freeze(["draft", "published", "disabled"]);
const REVELATION_TYPES = Object.freeze(['meccan', 'medinan']);

const MEDIA_TYPES = Object.freeze(['image', 'video', 'audio']);

const ANNOUNCEMENT_TYPES = Object.freeze(['general', 'info', 'warning', 'urgent']);
const ANNOUNCEMENT_PRIORITIES = Object.freeze(['low', 'normal', 'high', 'critical']);
const AUDIENCES = Object.freeze(['all', 'website', 'app']);

const NOTIFICATION_STATUS = Object.freeze({ DRAFT: 'draft', SCHEDULED: 'scheduled', SENDING: 'sending', SENT: 'sent', CANCELLED: 'cancelled', FAILED: 'failed' });
const NOTIFICATION_STATUS_VALUES = Object.freeze(Object.values(NOTIFICATION_STATUS));
const NOTIFICATION_AUDIENCES = Object.freeze(['all', 'android', 'ios', 'topic']);

const LANGUAGE_CODES = Object.freeze(['ar', 'en', 'ur', 'hi', 'gu', 'bn', 'other']);

module.exports = {
  CONTENT_STATUS,
  CONTENT_STATUS_VALUES,
  EVENT_STATUS,
  EVENT_STATUS_VALUES,
  ADMIN_STATUS,
  ADMIN_STATUS_VALUES,
  CENTER_STATUS_VALUES,
  QURAN_STATUS_VALUES,
  REVELATION_TYPES,
  MEDIA_TYPES,
  ANNOUNCEMENT_TYPES,
  ANNOUNCEMENT_PRIORITIES,
  AUDIENCES,
  NOTIFICATION_STATUS,
  NOTIFICATION_STATUS_VALUES,
  NOTIFICATION_AUDIENCES,
  LANGUAGE_CODES,
};
