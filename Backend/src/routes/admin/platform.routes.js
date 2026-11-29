'use strict';

const express = require('express');
const validate = require('../../middlewares/validate.middleware');
const { requirePermission, requireAnyPermission } = require('../../middlewares/auth.middleware');
const { uploadLimiter } = require('../../middlewares/rateLimit.middleware');
const { uploadSingle } = require('../../middlewares/upload.middleware');
const controllers = require('../../controllers');
const { app: v, common } = require('../../validators');
const { PERMISSIONS: P } = require('../../constants/permissions');

// ----- Website CMS: /admin/website/:key (homepage|navigation|footer|seo|about|mission|vision|values|leadership|contact)
const website = express.Router();
website.get('/:key', requirePermission(P.WEBSITE_READ), validate(v.websiteKeyParam), controllers.website.get);
website.put('/:key', requirePermission(P.WEBSITE_UPDATE), validate([...v.websiteKeyParam, ...v.websiteUpdate]), controllers.website.update);
website.patch('/:key', requirePermission(P.WEBSITE_UPDATE), validate([...v.websiteKeyParam, ...v.websiteUpdate]), controllers.website.update);

// ----- Mobile app settings
const app = express.Router();
app.get('/settings', requirePermission(P.APP_READ), controllers.app.getSettings);
app.put('/settings', requirePermission(P.APP_UPDATE), validate(v.settingsUpdate), controllers.app.updateSettings);
app.patch('/settings', requirePermission(P.APP_UPDATE), validate(v.settingsUpdate), controllers.app.updateSettings);

// ----- Push notifications
const notifications = express.Router();
notifications.get('/', requireAnyPermission(P.APP_READ, P.APP_NOTIFY), validate(v.notificationList), controllers.notifications.list);
notifications.post('/', requirePermission(P.APP_NOTIFY), validate(v.notificationCreate), controllers.notifications.create);
notifications.get('/:id', requireAnyPermission(P.APP_READ, P.APP_NOTIFY), validate(common.idParam()), controllers.notifications.getById);
notifications.put('/:id', requirePermission(P.APP_NOTIFY), validate([...common.idParam(), ...v.notificationUpdate]), controllers.notifications.update);
notifications.post('/:id/send', requirePermission(P.APP_NOTIFY), validate(common.idParam()), controllers.notifications.send);
notifications.post('/:id/cancel', requirePermission(P.APP_NOTIFY), validate(common.idParam()), controllers.notifications.cancel);
notifications.delete('/:id', requirePermission(P.APP_NOTIFY), validate(common.idParam()), controllers.notifications.remove);

// ----- Audit logs
const logs = express.Router();
logs.get('/', requirePermission(P.LOGS_READ), validate(v.logsList), controllers.logs.list);

// ----- Uploads: POST /admin/uploads/:kind  (image | pdf | audio | video), multipart field "file"
const uploads = express.Router();
uploads.post('/:kind', uploadLimiter, requireAnyPermission(P.MEDIA_CREATE, P.QURAN_CREATE), uploadSingle('file'), controllers.uploads.upload);

// ----- Dashboard
const dashboard = express.Router();
dashboard.get('/stats', controllers.dashboard.stats);
dashboard.get("/content-over-time", controllers.dashboard.contentOverTime);

module.exports = { website, app, notifications, logs, uploads, dashboard };
