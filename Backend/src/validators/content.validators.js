'use strict';

const { str, richText, url, enumField, bool, int, float, isoDate, time, tags, listQuery } = require('./common.validators');
const { CONTENT_STATUS_VALUES, EVENT_STATUS_VALUES, MEDIA_TYPES, ANNOUNCEMENT_TYPES, ANNOUNCEMENT_PRIORITIES, AUDIENCES, CENTER_STATUS_VALUES } = require('../constants/statuses');

const slug = () => str('slug', { max: 140 }).matches(/^[a-z0-9-]*$/i).withMessage('slug may only contain letters, numbers and dashes');
const publishing = (statuses = CONTENT_STATUS_VALUES) => [enumField('status', statuses), bool('featured'), isoDate('publishedAt')];

// ----- Islamic content -----
const contentFields = (required) => [
  str('title', { required, max: 200 }),
  str('arabicTitle', { max: 200 }),
  slug(),
  str('shortDescription', { max: 500 }),
  richText('content'),
  richText('arabicContent'),
  richText('englishContent'),
  str('category', { required, max: 60, lower: true }),
  str('author', { max: 120 }),
  url('coverImage'),
  ...tags(),
  ...publishing(),
];

// ----- Lectures -----
const lectureFields = (required) => [
  str('title', { required, max: 200 }),
  slug(),
  str('speaker', { required, max: 120 }),
  richText('description', { max: 20000 }),
  str('category', { max: 60, lower: true }),
  str('language', { max: 10, lower: true }),
  url('thumbnail'),
  url('audioUrl'),
  url('videoUrl'),
  int('duration', { min: 0, max: 24 * 60 * 60 }),
  ...tags(),
  ...publishing(),
];

// ----- News -----
const newsFields = (required) => [
  str('title', { required, max: 200 }),
  slug(),
  str('excerpt', { max: 500 }),
  richText('content'),
  url('featuredImage'),
  str('category', { max: 60, lower: true }),
  str('author', { max: 120 }),
  ...tags(),
  ...publishing(),
];

// ----- Events -----
const eventFields = (required) => [
  str('title', { required, max: 200 }),
  slug(),
  richText('description', { max: 50000 }),
  url('image'),
  isoDate('startDate', { required }),
  isoDate('endDate'),
  time('startTime'),
  time('endTime'),
  str('location', { max: 200 }),
  str('address', { max: 500 }),
  str('city', { max: 100 }),
  str('organizer', { max: 150 }),
  str('category', { max: 60, lower: true }),
  url('registrationUrl'),
  ...publishing(EVENT_STATUS_VALUES),
];

// ----- Media -----
const mediaFields = (required) => [
  str('title', { required, max: 200 }),
  str('description', { max: 2000 }),
  enumField('type', MEDIA_TYPES, { required }),
  url('url', { required }),
  url('thumbnail'),
  str('mimeType', { max: 100 }),
  int('size', { min: 0 }),
  int('duration', { min: 0 }),
  str('checksum', { max: 128 }),
  str('storageKey', { max: 512 }),
  str('storageProvider', { max: 32 }),
  str('category', { max: 60, lower: true }),
  ...tags(),
  ...publishing(),
];

// ----- Announcements -----
const announcementFields = (required) => [
  str('title', { required, max: 200 }),
  str('message', { required, max: 2000 }),
  enumField('type', ANNOUNCEMENT_TYPES),
  enumField('priority', ANNOUNCEMENT_PRIORITIES),
  enumField('audience', AUDIENCES),
  url('link'),
  isoDate('startAt'),
  isoDate('endAt'),
  ...publishing(),
];

// ----- Centers -----
const centerFields = (required) => [
  str('name', { required, max: 200 }),
  slug(),
  str('city', { required, max: 100 }),
  str('state', { max: 100 }),
  str('country', { max: 100 }),
  str('address', { max: 500 }),
  str('phone', { max: 30 }),
  str('email', { max: 254, lower: true }).isEmail().withMessage('email must be valid'),
  url('mapUrl'),
  float('latitude', { min: -90, max: 90 }),
  float('longitude', { min: -180, max: 180 }),
  richText('description', { max: 20000 }),
  url('image'),
  enumField('status', CENTER_STATUS_VALUES),
];

const build = (fields, filters) => ({
  list: listQuery(filters),
  create: fields(true),
  update: fields(false),
});

module.exports = {
  content: build(contentFields, ['status', 'category', 'featured', 'author', 'tag']),
  lecture: build(lectureFields, ['status', 'category', 'language', 'speaker', 'featured', 'tag']),
  news: build(newsFields, ['status', 'category', 'featured', 'author', 'tag']),
  event: build(eventFields, ['status', 'category', 'city', 'featured', 'from', 'to', 'timeframe']),
  media: build(mediaFields, ['status', 'type', 'category', 'featured', 'tag']),
  announcement: build(announcementFields, ['status', 'type', 'priority', 'audience']),
  center: build(centerFields, ['status', 'city', 'state', 'country']),
};
