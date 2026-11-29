'use strict';

const { app, request, connect, clearDatabase, disconnect, authAs, bearer } = require('./helpers');
const { AuditLog } = require('../src/models');

beforeAll(connect);
beforeEach(clearDatabase);
afterAll(disconnect);

describe('Islamic content, news and lectures CRUD', () => {
  test('content: create/read/update/publish/unpublish/archive/delete with audit trail', async () => {
    const { token } = await authAs('content_manager');
    const created = await request(app).post('/api/v1/admin/content').set(bearer(token)).send({ title: 'Islamic Lecture', category: 'Aqidah', content: '<p>Hello</p><script>alert(1)</script>', tags: ['Faith', 'BASICS'], role: 'super_admin', createdBy: '64b7f0c2a1b2c3d4e5f60718' });
    expect(created.status).toBe(201);
    expect(created.body.data.slug).toBe('islamic-lecture');
    expect(created.body.data.category).toBe('aqidah');
    expect(created.body.data.tags).toEqual(['faith', 'basics']);
    expect(created.body.data.content).not.toContain('<script>');
    expect(created.body.data.status).toBe('draft');
    expect(String(created.body.data.createdBy._id || created.body.data.createdBy)).not.toBe('64b7f0c2a1b2c3d4e5f60718');
    const id = created.body.data._id;

    // duplicate title => unique slug suffix
    const second = await request(app).post('/api/v1/admin/content').set(bearer(token)).send({ title: 'Islamic Lecture', category: 'aqidah' });
    expect(second.body.data.slug).toBe('islamic-lecture-2');

    const updated = await request(app).put(`/api/v1/admin/content/${id}`).set(bearer(token)).send({ title: 'Updated title', featured: true });
    expect(updated.status).toBe(200);
    expect(updated.body.data.slug).toBe('islamic-lecture'); // slug is stable
    expect(updated.body.data.featured).toBe(true);

    const publish = await request(app).post(`/api/v1/admin/content/${id}/publish`).set(bearer(token));
    expect(publish.body.data.status).toBe('published');
    expect(publish.body.data.publishedAt).toBeTruthy();
    expect((await request(app).post(`/api/v1/admin/content/${id}/unpublish`).set(bearer(token))).body.data.status).toBe('draft');
    expect((await request(app).post(`/api/v1/admin/content/${id}/archive`).set(bearer(token))).body.data.status).toBe('archived');

    const list = await request(app).get('/api/v1/admin/content?status=archived').set(bearer(token));
    expect(list.body.data).toHaveLength(1);
    expect((await request(app).get('/api/v1/admin/content?status=published').set(bearer(token))).body.data).toHaveLength(0);

    const del = await request(app).delete(`/api/v1/admin/content/${id}`).set(bearer(token));
    expect(del.status).toBe(200);
    expect((await request(app).get(`/api/v1/admin/content/${id}`).set(bearer(token))).status).toBe(404);
    const actions = (await AuditLog.find({ module: 'content' })).map((l) => l.action).sort();
    expect(actions).toEqual(expect.arrayContaining(['create', 'update', 'publish', 'unpublish', 'archive', 'delete']));
  });

  test('content validation errors are reported with 422', async () => {
    const { token } = await authAs('editor');
    const res = await request(app).post('/api/v1/admin/content').set(bearer(token)).send({ title: '', coverImage: 'not a url', status: 'weird', tags: 'x' });
    expect(res.status).toBe(422);
    const fields = res.body.errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(['title', 'category', 'coverImage', 'status', 'tags']));
  });

  test('news: publishing lifecycle and public visibility by slug', async () => {
    const { token } = await authAs('content_manager');
    const draft = await request(app).post('/api/v1/admin/news').set(bearer(token)).send({ title: 'Ramadan Announcement', excerpt: 'Short', content: '<p>x</p>', category: 'Community' });
    expect(draft.status).toBe(201);
    expect((await request(app).get('/api/v1/public/news')).body.data).toHaveLength(0);
    expect((await request(app).get('/api/v1/public/news/ramadan-announcement')).status).toBe(404);

    await request(app).post(`/api/v1/admin/news/${draft.body.data._id}/publish`).set(bearer(token));
    const pub = await request(app).get('/api/v1/public/news/ramadan-announcement');
    expect(pub.status).toBe(200);
    expect(pub.body.data.createdBy).toBeUndefined();
    expect(pub.body.data.updatedBy).toBeUndefined();
    const list = await request(app).get('/api/v1/public/news?category=community');
    expect(list.body.data).toHaveLength(1);
    expect(list.body.meta).toEqual({ page: 1, limit: 20, total: 1, totalPages: 1 });

    // explicit slug collision resolution
    const other = await request(app).post('/api/v1/admin/news').set(bearer(token)).send({ title: 'Other', slug: 'ramadan-announcement' });
    expect(other.body.data.slug).toBe('ramadan-announcement-2');

    await request(app).post(`/api/v1/admin/news/${draft.body.data._id}/archive`).set(bearer(token));
    expect((await request(app).get('/api/v1/public/news/ramadan-announcement')).status).toBe(404);
  });

  test('lectures: CRUD, pagination limits and text search', async () => {
    const { token } = await authAs('media_manager');
    for (let i = 1; i <= 25; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      await request(app).post('/api/v1/admin/lectures').set(bearer(token)).send({ title: `Lecture ${i}`, speaker: i % 2 ? 'Speaker A' : 'Speaker B', language: 'UR', duration: 60 * i, status: 'published' });
    }
    const page1 = await request(app).get('/api/v1/admin/lectures?limit=10&sort=title').set(bearer(token));
    expect(page1.body.data).toHaveLength(10);
    expect(page1.body.meta).toEqual({ page: 1, limit: 10, total: 25, totalPages: 3 });
    const page3 = await request(app).get('/api/v1/admin/lectures?limit=10&page=3').set(bearer(token));
    expect(page3.body.data).toHaveLength(5);
    const capped = await request(app).get('/api/v1/public/lectures?limit=500');
    expect(capped.body.meta.limit).toBe(100);
    const bySpeaker = await request(app).get('/api/v1/public/lectures?speaker=Speaker%20B');
    expect(bySpeaker.body.meta.total).toBe(12);
    const search = await request(app).get('/api/v1/public/lectures?q=lecture%2025');
    expect(search.status).toBe(200);
    expect(search.body.data.some((l) => l.title === 'Lecture 25')).toBe(true);
    // unsupported sort field falls back to default instead of erroring
    expect((await request(app).get('/api/v1/public/lectures?sort=__proto__')).status).toBe(200);
    const invalidPage = await request(app).get('/api/v1/public/lectures?page=0');
    expect(invalidPage.status).toBe(422);
    const invalid = await request(app).post('/api/v1/admin/lectures').set(bearer(token)).send({ title: 'No speaker', audioUrl: 'ftp://bad' });
    expect(invalid.status).toBe(422);
    const bad = await request(app).delete('/api/v1/admin/lectures/64b7f0c2a1b2c3d4e5f60718').set(bearer(token));
    expect(bad.status).toBe(403);
  });
});
