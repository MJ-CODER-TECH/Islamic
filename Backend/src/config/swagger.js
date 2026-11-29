'use strict';

const swaggerUi = require('swagger-ui-express');
const config = require('./env');
const openapi = require('../docs/openapi');
const { docsBasicAuth } = require('../middlewares/request.middleware');

/**
 * Mounts Swagger UI at /api/v1/docs (+ raw spec at /api/v1/docs.json).
 * Enabled automatically outside production; in production only when ENABLE_API_DOCS=true
 * and protected by HTTP basic auth (DOCS_USER / DOCS_PASSWORD).
 */
const mountDocs = (app) => {
  if (!config.docs.enabled) return;
  const base = `${config.apiPrefix}/docs`;
  app.get(`${base}.json`, docsBasicAuth, (req, res) => res.json(openapi));
  app.use(base, docsBasicAuth, swaggerUi.serve, swaggerUi.setup(openapi, { customSiteTitle: 'Sunni Dawate Islami API Docs' }));
};

module.exports = { mountDocs };
