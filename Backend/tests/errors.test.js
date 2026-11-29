'use strict';

const express = require('express');
const { app, request, connect, clearDatabase, disconnect, authAs, bearer } = require('./helpers');
const { createErrorHandler, notFoundHandler } = require('../src/middlewares/error.middleware');
const { redactObject, redactString } = require('../src/utils/redact');

beforeAll(connect);
beforeEach(clearDatabase);
afterAll(disconnect);

describe('Error handling, validation and security hygiene', () => {
  test('unknown routes return the standard 404 body', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toEqual(expect.objectContaining({ success: false, message: 'Resource not found' }));
  });

  test('invalid ObjectIds and malformed payloads are rejected before hitting the database', async () => {
    const { token } = await authAs('super_admin');
    const res = await request(app).get('/api/v1/admin/news/123').set(bearer(token));
    expect(res.status).toBe(422);
    expect(res.body.errors[0].field).toBe('id');
    const malformed = await request(app).post('/api/v1/admin/news').set(bearer(token)).set('Content-Type', 'application/json').send('{"title": ');
    expect(malformed.status).toBe(400);
    const injected = await request(app).get('/api/v1/admin/news?status[$ne]=draft').set(bearer(token));
    expect(injected.status).toBe(422);
    const huge = await request(app).post('/api/v1/admin/news').set(bearer(token)).send({ title: 'x', content: 'a'.repeat(2 * 1024 * 1024) });
    expect(huge.status).toBe(413);
  });

  test('production error handler never leaks stack traces or internals', async () => {
    const mini = express();
    mini.get('/boom', () => { throw new Error('secret internal detail /var/app/file.js'); });
    mini.get('/missing', notFoundHandler);
    mini.use(notFoundHandler);
    mini.use(createErrorHandler({ exposeDetails: false }));
    const res = await request(mini).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ success: false, message: 'Internal server error', errors: [], code: 'INTERNAL_ERROR' });
    expect(JSON.stringify(res.body)).not.toContain('secret internal detail');
    expect(res.body.stack).toBeUndefined();
    expect(res.body.debug).toBeUndefined();
  });

  test('development error handler exposes debug details separately', async () => {
    const mini = express();
    mini.get('/boom', () => { throw new Error('dev detail'); });
    mini.use(createErrorHandler({ exposeDetails: true }));
    const res = await request(mini).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body.debug.message).toBe('dev detail');
  });

  test('security headers are present and x-powered-by is removed', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(expect.objectContaining({ success: true, status: 'ok', database: 'connected' }));
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-request-id']).toBeDefined();
  });

  test('CORS allows whitelisted origins only and never uses a wildcard', async () => {
    const ok = await request(app).get('/api/v1/public/news').set('Origin', 'http://allowed.test');
    expect(ok.headers['access-control-allow-origin']).toBe('http://allowed.test');
    const denied = await request(app).get('/api/v1/public/news').set('Origin', 'http://evil.test');
    expect(denied.status).toBe(403);
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
    const noOrigin = await request(app).get('/api/v1/public/news');
    expect(noOrigin.status).toBe(200);
    expect(noOrigin.headers['access-control-allow-origin']).not.toBe('*');
  });

  test('log redaction removes secrets', () => {
    const redacted = redactObject({ email: 'a@b.c', password: 'x', nested: { refreshToken: 'y', authorization: 'Bearer abc' }, list: [{ apiKey: 'z' }] });
    expect(redacted).toEqual({ email: 'a@b.c', password: '[REDACTED]', nested: { refreshToken: '[REDACTED]', authorization: '[REDACTED]' }, list: [{ apiKey: '[REDACTED]' }] });
    expect(redactString('/reset?token=abc123&x=1')).toBe('/reset?token=[REDACTED]&x=1');
    expect(redactString('Bearer eyJhbGciOi.abc.def')).toBe('Bearer [REDACTED]');
  });

  test('API docs are served in non-production', async () => {
    const res = await request(app).get('/api/v1/docs.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.paths['/auth/login']).toBeDefined();
    expect(res.body.paths['/admin/news']).toBeDefined();
    expect(res.body.paths['/public/news/{slug}']).toBeDefined();
    expect(res.body.paths['/app/settings']).toBeDefined();
    expect(res.body.paths['/quran/surahs']).toBeDefined();
  });
});
