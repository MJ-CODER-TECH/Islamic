'use strict';

const { body, param } = require('express-validator');
const { str, url, bool, isoDate, enumField, objectIdArray, listQuery, optional } = require('./common.validators');
const { AppSettings } = require('../models');
const { NOTIFICATION_AUDIENCES } = require('../constants/statuses');
const { WEBSITE_SECTION_KEYS } = require('../constants/website');

const version = (field) => optional(body(field)).isString().trim().matches(/^\d+(\.\d+){0,3}$/).withMessage(`${field} must be a semantic version like 1.2.3`);

const settingsUpdate = [
  optional(body('homeSections')).isArray({ max: 20 }).withMessage('homeSections must be an array'),
  body('homeSections.*.key').if(body('homeSections').exists()).isString().trim().isLength({ min: 1, max: 50 }),
  body('homeSections.*.title').optional().isString().trim().isLength({ max: 100 }),
  body('homeSections.*.type').if(body('homeSections').exists()).isIn(AppSettings.HOME_SECTION_TYPES).withMessage('Invalid home section type'),
  body('homeSections.*.enabled').optional().isBoolean({ strict: true }),
  body('homeSections.*.order').optional().isInt({ min: 0, max: 100 }).toInt(),
  body('homeSections.*.itemLimit').optional().isInt({ min: 1, max: 20 }).toInt(),
  ...objectIdArray('featuredContent'),
  ...objectIdArray('featuredLectures'),
  ...objectIdArray('featuredEvents'),
  optional(body('banners')).isArray({ max: 20 }).withMessage('banners must be an array'),
  body('banners.*.title').optional().isString().trim().isLength({ max: 120 }),
  body('banners.*.imageUrl').if(body('banners').exists()).isURL({ protocols: ['http', 'https'], require_protocol: true, require_tld: false }).withMessage('banner imageUrl must be a valid URL'),
  body('banners.*.linkUrl').optional().isString().trim().isLength({ max: 2048 }),
  body('banners.*.order').optional().isInt({ min: 0, max: 100 }).toInt(),
  body('banners.*.isActive').optional().isBoolean({ strict: true }),
  body('banners.*.startAt').optional().isISO8601().toDate(),
  body('banners.*.endAt').optional().isISO8601().toDate(),
  version('latestVersion.android'),
  version('latestVersion.ios'),
  version('minimumSupportedVersion.android'),
  version('minimumSupportedVersion.ios'),
  bool('forceUpdate'),
  bool('maintenanceMode'),
  str('maintenanceMessage', { max: 500 }),
  url('playStoreUrl'),
  url('appStoreUrl'),
];

const notificationFields = (required) => [
  str('title', { required, max: 150 }),
  str('message', { required, max: 1000 }),
  url('image'),
  enumField('targetAudience', NOTIFICATION_AUDIENCES),
  str('topic', { max: 100 }),
  optional(body('data')).custom((value) => value && typeof value === 'object' && !Array.isArray(value) && JSON.stringify(value).length <= 4000).withMessage('data must be a small object'),
  isoDate('scheduledAt'),
];

const websiteKeyParam = [param('key').isIn(WEBSITE_SECTION_KEYS).withMessage('Unknown website section')];
const websiteUpdate = [body().custom((value) => value && typeof value === 'object' && !Array.isArray(value)).withMessage('Body must be an object')];

module.exports = {
  settingsUpdate,
  notificationList: listQuery(['status', 'targetAudience']),
  notificationCreate: notificationFields(true),
  notificationUpdate: notificationFields(false),
  websiteKeyParam,
  websiteUpdate,
  logsList: listQuery(['admin', 'module', 'action', 'resourceId', 'from', 'to']),
};
