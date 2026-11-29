'use strict';

const validate = require('../../middlewares/validate.middleware');
const { requirePermission } = require('../../middlewares/auth.middleware');
const createCrudRouter = require('../crudRouter');
const { admin: c } = require('../../controllers');
const validators = require('../../validators');
const { PERMISSIONS: P } = require('../../constants/permissions');
const { idParam } = require('../../validators/common.validators');

const content = createCrudRouter({
  controller: c.content,
  validators: validators.content,
  permissions: { read: P.CONTENT_READ, create: P.CONTENT_CREATE, update: P.CONTENT_UPDATE, delete: P.CONTENT_DELETE, publish: P.CONTENT_PUBLISH },
});

const lectures = createCrudRouter({
  controller: c.lectures,
  validators: validators.lecture,
  permissions: { read: P.LECTURES_READ, create: P.LECTURES_CREATE, update: P.LECTURES_UPDATE, delete: P.LECTURES_DELETE },
});

const news = createCrudRouter({
  controller: c.news,
  validators: validators.news,
  permissions: { read: P.NEWS_READ, create: P.NEWS_CREATE, update: P.NEWS_UPDATE, delete: P.NEWS_DELETE, publish: P.NEWS_PUBLISH },
});

const events = createCrudRouter({
  controller: c.events,
  validators: validators.event,
  permissions: { read: P.EVENTS_READ, create: P.EVENTS_CREATE, update: P.EVENTS_UPDATE, delete: P.EVENTS_DELETE, publish: P.EVENTS_PUBLISH },
  extend: (router) => {
    router.post('/:id/cancel', requirePermission(P.EVENTS_PUBLISH), validate(idParam()), c.events.cancel);
  },
});

const media = createCrudRouter({
  controller: c.media,
  validators: validators.media,
  permissions: { read: P.MEDIA_READ, create: P.MEDIA_CREATE, update: P.MEDIA_UPDATE, delete: P.MEDIA_DELETE },
});

const announcements = createCrudRouter({
  controller: c.announcements,
  validators: validators.announcement,
  permissions: { read: P.CONTENT_READ, create: P.CONTENT_CREATE, update: P.CONTENT_UPDATE, delete: P.CONTENT_DELETE, publish: P.CONTENT_PUBLISH },
});

const centers = createCrudRouter({
  controller: c.centers,
  validators: validators.center,
  publishable: false,
  permissions: { read: P.WEBSITE_READ, create: P.WEBSITE_UPDATE, update: P.WEBSITE_UPDATE, delete: P.WEBSITE_UPDATE },
});

module.exports = { content, lectures, news, events, media, announcements, centers };
