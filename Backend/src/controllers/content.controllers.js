'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const requestContext = require('../utils/requestContext');
const { createCrudController, createPublicController } = require('./crud.controller');
const services = require('../services');

const admin = {
  content: createCrudController(services.contentService),
  lectures: createCrudController(services.lectureService),
  news: createCrudController(services.newsService),
  events: {
    ...createCrudController(services.eventService),
    cancel: asyncHandler(async (req, res) => sendSuccess(res, { message: 'Event cancelled', data: await services.eventService.cancel(req.params.id, req.admin, requestContext(req)) })),
  },
  media: createCrudController(services.mediaService),
  announcements: createCrudController(services.announcementService),
  centers: createCrudController(services.centerService),
};

const pub = {
  content: createPublicController(services.contentService),
  lectures: createPublicController(services.lectureService),
  news: createPublicController(services.newsService),
  events: {
    ...createPublicController(services.eventService),
    upcoming: asyncHandler(async (req, res) => { const { items, meta } = await services.eventService.upcoming(req.query, { publicOnly: true }); sendSuccess(res, { data: items, meta }); }),
    past: asyncHandler(async (req, res) => { const { items, meta } = await services.eventService.past(req.query, { publicOnly: true }); sendSuccess(res, { data: items, meta }); }),
  },
  media: createPublicController(services.mediaService),
  centers: createPublicController(services.centerService),
  announcements: (channel) => asyncHandler(async (req, res) => sendSuccess(res, { data: await services.announcementService.active(channel, { limit: req.query.limit }) })),
  search: asyncHandler(async (req, res) => sendSuccess(res, { data: await services.dashboardService.publicSearch(req.query.q, { limit: req.query.limit }) })),
};

module.exports = { admin, pub };
