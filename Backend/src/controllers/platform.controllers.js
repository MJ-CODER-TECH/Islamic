'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendCreated } = require('../utils/apiResponse');
const requestContext = require('../utils/requestContext');
const services = require('../services');
const { getDatabaseStatus, isDatabaseConnected } = require('../config/database');

const ctx = requestContext;

const website = {
  get: asyncHandler(async (req, res) => sendSuccess(res, { data: await services.websiteService.getSection(req.params.key) })),
  update: asyncHandler(async (req, res) => sendSuccess(res, { message: `Website ${req.params.key} updated`, data: await services.websiteService.updateSection(req.params.key, req.body, req.admin, ctx(req)) })),
  publicGet: asyncHandler(async (req, res) => sendSuccess(res, { data: await services.websiteService.getPublicSection(req.params.key) })),
  publicAll: asyncHandler(async (req, res) => sendSuccess(res, { data: await services.websiteService.getAllPublicSections() })),
};

const app = {
  getSettings: asyncHandler(async (req, res) => sendSuccess(res, { data: await services.appSettingsService.get() })),
  updateSettings: asyncHandler(async (req, res) => sendSuccess(res, { message: 'App settings updated', data: await services.appSettingsService.update(req.body, req.admin, ctx(req)) })),
  publicSettings: asyncHandler(async (req, res) => sendSuccess(res, { data: await services.appSettingsService.getPublic() })),
  home: asyncHandler(async (req, res) => sendSuccess(res, { data: await services.appSettingsService.getHome() })),
};

const notifications = {
  list: asyncHandler(async (req, res) => { const { items, meta } = await services.notificationService.list(req.query); sendSuccess(res, { data: items, meta }); }),
  getById: asyncHandler(async (req, res) => sendSuccess(res, { data: await services.notificationService.getById(req.params.id) })),
  create: asyncHandler(async (req, res) => sendCreated(res, { message: 'Notification created', data: await services.notificationService.create(req.body, req.admin, ctx(req)) })),
  update: asyncHandler(async (req, res) => sendSuccess(res, { message: 'Notification updated', data: await services.notificationService.update(req.params.id, req.body, req.admin, ctx(req)) })),
  remove: asyncHandler(async (req, res) => { const doc = await services.notificationService.remove(req.params.id, req.admin, ctx(req)); sendSuccess(res, { message: 'Notification deleted', data: { _id: doc._id } }); }),
  cancel: asyncHandler(async (req, res) => sendSuccess(res, { message: 'Notification cancelled', data: await services.notificationService.cancel(req.params.id, req.admin, ctx(req)) })),
  send: asyncHandler(async (req, res) => {
    const doc = await services.notificationService.send(req.params.id, req.admin, ctx(req));
    const simulated = doc.providerResponse && doc.providerResponse.simulated;
    sendSuccess(res, { message: simulated ? 'Notification recorded as sent (simulated: no push provider configured)' : 'Notification sent', data: doc });
  }),
};

const logs = {
  list: asyncHandler(async (req, res) => { const { items, meta } = await services.auditService.list(req.query); sendSuccess(res, { data: items, meta }); }),
};

const uploads = {
  upload: asyncHandler(async (req, res) => sendCreated(res, { message: 'File uploaded successfully', data: await services.uploadService.process(req.file, req.uploadKind, req.admin, ctx(req)) })),
};

const dashboard = {
  stats: asyncHandler(async (req, res) =>
    sendSuccess(res, {
      data: await services.dashboardService.stats(),
    }),
  ),

  contentOverTime: asyncHandler(async (req, res) =>
    sendSuccess(res, {
      data: await services.dashboardService.contentOverTime(req.query.range),
    }),
  ),
};

const health = (req, res) => {
  const connected = isDatabaseConnected();
  res.status(connected ? 200 : 503).json({
    success: connected,
    status: connected ? 'ok' : 'degraded',
    database: getDatabaseStatus(),
    timestamp: new Date().toISOString(),
    uptime: Math.round(process.uptime()),
  });
};

module.exports = { website, app, notifications, logs, uploads, dashboard, health };
