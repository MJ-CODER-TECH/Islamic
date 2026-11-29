'use strict';

const { app, request, connect, clearDatabase, disconnect, authAs, bearer } = require('./helpers');

beforeAll(connect);
beforeEach(clearDatabase);
afterAll(disconnect);

const newsPayload = { title: 'RBAC news', content: '<p>Body</p>' };

describe('RBAC / authorization', () => {
  test('all admin routes require authentication', async () => {
    for (const path of ['/api/v1/admin/news', '/api/v1/admin/users', '/api/v1/admin/quran/surahs', '/api/v1/admin/app/settings', '/api/v1/admin/logs']) {
      // eslint-disable-next-line no-await-in-loop
      const res = await request(app).get(path);
      expect(res.status).toBe(401);
      expect(res.body).toEqual(expect.objectContaining({ success: false, message: 'Authentication required' }));
    }
  });

  test('editor can create but not delete news; super admin can', async () => {
    const editor = await authAs('editor');
    const sup = await authAs('super_admin');
    const created = await request(app).post('/api/v1/admin/news').set(bearer(editor.token)).send(newsPayload);
    expect(created.status).toBe(201);
    const id = created.body.data._id;

    const del = await request(app).delete(`/api/v1/admin/news/${id}`).set(bearer(editor.token));
    expect(del.status).toBe(403);
    expect(del.body).toEqual(expect.objectContaining({ success: false, message: 'Insufficient permissions' }));

    const publish = await request(app).post(`/api/v1/admin/news/${id}/publish`).set(bearer(editor.token));
    expect(publish.status).toBe(403);

    const okDel = await request(app).delete(`/api/v1/admin/news/${id}`).set(bearer(sup.token));
    expect(okDel.status).toBe(200);
  });

  test('non super admins cannot manage admin users or read logs', async () => {
    const editor = await authAs('content_manager');
    expect((await request(app).get('/api/v1/admin/users').set(bearer(editor.token))).status).toBe(403);
    expect((await request(app).post('/api/v1/admin/users').set(bearer(editor.token)).send({ name: 'X', email: 'x@test.local', password: 'Password123' })).status).toBe(403);
    expect((await request(app).get('/api/v1/admin/logs').set(bearer(editor.token))).status).toBe(403);
  });

  test('media manager cannot touch website settings, event manager can publish events', async () => {
    const media = await authAs('media_manager');
    expect((await request(app).put('/api/v1/admin/website/homepage').set(bearer(media.token)).send({ heroTitle: 'x' })).status).toBe(403);
    const events = await authAs('event_manager');
    const created = await request(app).post('/api/v1/admin/events').set(bearer(events.token)).send({ title: 'Ev', startDate: '2030-01-01T10:00:00Z' });
    expect(created.status).toBe(201);
    expect((await request(app).post(`/api/v1/admin/events/${created.body.data._id}/publish`).set(bearer(events.token))).status).toBe(200);
    expect((await request(app).post('/api/v1/admin/news').set(bearer(events.token)).send(newsPayload)).status).toBe(403);
  });

  test('explicitly granted permissions extend role defaults', async () => {
    const editor = await authAs('editor', { permissions: ['news.delete'] });
    const created = await request(app).post('/api/v1/admin/news').set(bearer(editor.token)).send(newsPayload);
    const del = await request(app).delete(`/api/v1/admin/news/${created.body.data._id}`).set(bearer(editor.token));
    expect(del.status).toBe(200);
  });

  test('client supplied role/permission fields are ignored for authorization', async () => {
    const editor = await authAs('editor');
    const res = await request(app).delete('/api/v1/admin/news/64b7f0c2a1b2c3d4e5f60718').set(bearer(editor.token)).set('x-role', 'super_admin').send({ role: 'super_admin', permissions: ['news.delete'] });
    expect(res.status).toBe(403);
  });

  test('suspending an admin immediately invalidates their access token', async () => {
    const sup = await authAs('super_admin');
    const editor = await authAs('editor');
    expect((await request(app).get('/api/v1/auth/me').set(bearer(editor.token))).status).toBe(200);
    const suspend = await request(app).post(`/api/v1/admin/users/${editor.admin._id}/suspend`).set(bearer(sup.token));
    expect(suspend.status).toBe(200);
    const after = await request(app).get('/api/v1/auth/me').set(bearer(editor.token));
    expect([401, 403]).toContain(after.status);
  });
});
