'use strict';

const { app, request, connect, clearDatabase, disconnect, authAs, bearer } = require('./helpers');

beforeAll(connect);
beforeEach(clearDatabase);
afterAll(disconnect);

describe('Public / mobile API restrictions and CMS modules', () => {
  test('public and app routes never expose drafts or internal fields and ignore status filters', async () => {
    const { token } = await authAs('content_manager');
    await request(app).post('/api/v1/admin/content').set(bearer(token)).send({ title: 'Draft content', category: 'fiqh' });
    await request(app).post('/api/v1/admin/content').set(bearer(token)).send({ title: 'Live content', category: 'fiqh', status: 'published' });
    for (const base of ['/api/v1/public', '/api/v1/app']) {
      // eslint-disable-next-line no-await-in-loop
      const res = await request(app).get(`${base}/content?status=draft`);
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].title).toBe('Live content');
      expect(res.body.data[0].createdBy).toBeUndefined();
    }
    // no admin data reachable through public prefixes
    expect((await request(app).get('/api/v1/public/users')).status).toBe(404);
    expect((await request(app).get('/api/v1/public/logs')).status).toBe(404);
    expect((await request(app).post('/api/v1/public/content').send({ title: 'x' })).status).toBe(404);
  });

  test('announcements: only active, published and audience-matched items are returned', async () => {
    const { token } = await authAs('content_manager');
    const base = { message: 'Message body' };
    await request(app).post('/api/v1/admin/announcements').set(bearer(token)).send({ ...base, title: 'Active all', status: 'published' });
    await request(app).post('/api/v1/admin/announcements').set(bearer(token)).send({ ...base, title: 'App only', status: 'published', audience: 'app', priority: 'high' });
    await request(app).post('/api/v1/admin/announcements').set(bearer(token)).send({ ...base, title: 'Expired', status: 'published', startAt: '2020-01-01T00:00:00Z', endAt: '2020-02-01T00:00:00Z' });
    await request(app).post('/api/v1/admin/announcements').set(bearer(token)).send({ ...base, title: 'Future', status: 'published', startAt: '2999-01-01T00:00:00Z' });
    await request(app).post('/api/v1/admin/announcements').set(bearer(token)).send({ ...base, title: 'Draft' });
    const web = await request(app).get('/api/v1/public/announcements');
    expect(web.body.data.map((a) => a.title)).toEqual(['Active all']);
    const mobile = await request(app).get('/api/v1/app/announcements');
    expect(mobile.body.data.map((a) => a.title).sort()).toEqual(['Active all', 'App only']);
    const invalidDates = await request(app).post('/api/v1/admin/announcements').set(bearer(token)).send({ ...base, title: 'Bad', startAt: '2030-01-02T00:00:00Z', endAt: '2030-01-01T00:00:00Z' });
    expect(invalidDates.status).toBe(422);
  });

  test('centers: CRUD + public search/filter/pagination', async () => {
    const { token } = await authAs('super_admin');
    const c1 = await request(app).post('/api/v1/admin/centers').set(bearer(token)).send({ name: 'Sample Center North', city: 'Sample City', state: 'Sample State', latitude: 19.07, longitude: 72.87, email: 'north@example.org' });
    expect(c1.status).toBe(201);
    expect(c1.body.data.slug).toBe('sample-center-north');
    await request(app).post('/api/v1/admin/centers').set(bearer(token)).send({ name: 'Sample Center South', city: 'Other City', status: 'inactive' });
    const badGeo = await request(app).post('/api/v1/admin/centers').set(bearer(token)).send({ name: 'Bad', city: 'X', latitude: 123 });
    expect(badGeo.status).toBe(422);
    const list = await request(app).get('/api/v1/public/centers?q=north&city=Sample%20City');
    expect(list.body.data).toHaveLength(1);
    expect((await request(app).get('/api/v1/public/centers')).body.meta.total).toBe(1); // inactive hidden
    expect((await request(app).get('/api/v1/public/centers/sample-center-south')).status).toBe(404);
    expect((await request(app).get('/api/v1/public/centers/sample-center-north')).status).toBe(200);
    expect((await request(app).get('/api/v1/admin/centers').set(bearer(token))).body.meta.total).toBe(2);
    expect((await request(app).post('/api/v1/admin/centers/64b7f0c2a1b2c3d4e5f60718/publish').set(bearer(token))).status).toBe(404);
  });

  test('media: CRUD + public listing hides storage internals', async () => {
    const { token } = await authAs('media_manager');
    const created = await request(app).post('/api/v1/admin/media').set(bearer(token)).send({ title: 'Gallery image', type: 'image', url: 'https://cdn.example.org/a.jpg', storageKey: 'images/a.jpg', storageProvider: 'local', status: 'published' });
    expect(created.status).toBe(201);
    expect(String(created.body.data.uploadedBy)).toBeTruthy();
    const badType = await request(app).post('/api/v1/admin/media').set(bearer(token)).send({ title: 'x', type: 'document', url: 'https://cdn.example.org/a.pdf' });
    expect(badType.status).toBe(422);
    const pub = await request(app).get('/api/v1/public/media?type=image');
    expect(pub.body.data).toHaveLength(1);
    expect(pub.body.data[0].storageKey).toBeUndefined();
    expect(pub.body.data[0].uploadedBy).toBeUndefined();
    const single = await request(app).get(`/api/v1/public/media/${created.body.data._id}`);
    expect(single.status).toBe(200);
    expect((await request(app).delete(`/api/v1/admin/media/${created.body.data._id}`).set(bearer(token))).status).toBe(200);
  });

  test('website CMS sections: whitelisted fields, sanitisation and public read', async () => {
    const { token } = await authAs('content_manager');
    const upd = await request(app).put('/api/v1/admin/website/homepage').set(bearer(token)).send({ heroTitle: 'Welcome <b>x</b>', heroImage: 'https://cdn.example.org/hero.jpg', showLatestNews: true, hacked: 'no', __proto__: { a: 1 } });
    expect(upd.status).toBe(200);
    expect(upd.body.data.data).toEqual({ heroTitle: 'Welcome x', heroImage: 'https://cdn.example.org/hero.jpg', showLatestNews: true });
    const bad = await request(app).put('/api/v1/admin/website/seo').set(bearer(token)).send({ keywords: 'not-array', ogImage: 'javascript:alert(1)' });
    expect(bad.status).toBe(422);
    expect(bad.body.errors.map((e) => e.field).sort()).toEqual(['keywords', 'ogImage']);
    expect((await request(app).put('/api/v1/admin/website/unknown').set(bearer(token)).send({})).status).toBe(422);
    const about = await request(app).put('/api/v1/admin/website/about').set(bearer(token)).send({ title: 'About', content: '<p>Safe</p><img src="x" onerror="alert(1)">' });
    expect(about.body.data.data.content).not.toContain('onerror');
    const pub = await request(app).get('/api/v1/public/website/homepage');
    expect(pub.status).toBe(200);
    expect(pub.body.data.data.heroTitle).toBe('Welcome x');
    expect(pub.body.data.updatedBy).toBeUndefined();
    const all = await request(app).get('/api/v1/public/website');
    expect(Object.keys(all.body.data)).toEqual(expect.arrayContaining(['homepage', 'navigation', 'footer', 'seo', 'about', 'mission', 'vision', 'values', 'leadership', 'contact']));
    expect((await request(app).get('/api/v1/public/website/leadership')).body.data.data).toEqual({});
  });

  test('mobile app settings, home feed and notifications', async () => {
    const sup = await authAs('super_admin');
    const lecture = await request(app).post('/api/v1/admin/lectures').set(bearer(sup.token)).send({ title: 'Featured lecture', speaker: 'Sample Speaker', status: 'published', featured: true });
    const settings = await request(app).put('/api/v1/admin/app/settings').set(bearer(sup.token)).send({
      homeSections: [{ key: 'lectures', title: 'Lectures', type: 'featured_lectures', order: 1 }, { key: 'ann', title: 'Announcements', type: 'announcements', order: 0 }, { key: 'off', type: 'latest_news', enabled: false }],
      featuredLectures: [lecture.body.data._id],
      latestVersion: { android: '1.2.0', ios: '1.2.0' },
      minimumSupportedVersion: { android: '1.0.0' },
      forceUpdate: false,
      maintenanceMode: false,
      playStoreUrl: 'https://play.google.com/store/apps/details?id=org.example.app',
      banners: [{ title: 'Banner', imageUrl: 'https://cdn.example.org/b.jpg', order: 1 }, { title: 'Expired', imageUrl: 'https://cdn.example.org/c.jpg', endAt: '2020-01-01T00:00:00Z' }],
    });
    expect(settings.status).toBe(200);
    expect(settings.body.data.latestVersion.android).toBe('1.2.0');
    expect((await request(app).put('/api/v1/admin/app/settings').set(bearer(sup.token)).send({ latestVersion: { android: 'abc' } })).status).toBe(422);

    const pub = await request(app).get('/api/v1/app/settings');
    expect(pub.status).toBe(200);
    expect(pub.body.data.banners).toHaveLength(1);
    expect(pub.body.data.homeSections.map((s) => s.key)).toEqual(['ann', 'lectures']);
    expect(pub.body.data.featuredLectures).toBeUndefined();
    expect(pub.body.data.updatedBy).toBeUndefined();

    const home = await request(app).get('/api/v1/app/home');
    expect(home.status).toBe(200);
    expect(home.body.data.sections.map((s) => s.type)).toEqual(['announcements', 'featured_lectures']);
    expect(home.body.data.sections[1].items[0].title).toBe('Featured lecture');

    const editor = await authAs('editor');
    expect((await request(app).get('/api/v1/app/settings').set(bearer(editor.token))).status).toBe(200);
    expect((await request(app).put('/api/v1/admin/app/settings').set(bearer(editor.token)).send({ forceUpdate: true })).status).toBe(403);
    expect((await request(app).post('/api/v1/admin/notifications').set(bearer(editor.token)).send({ title: 'x', message: 'y' })).status).toBe(403);

    const notif = await request(app).post('/api/v1/admin/notifications').set(bearer(sup.token)).send({ title: 'Jumu\'ah reminder', message: 'Reminder text', targetAudience: 'all' });
    expect(notif.status).toBe(201);
    expect(notif.body.data.status).toBe('draft');
    const sent = await request(app).post(`/api/v1/admin/notifications/${notif.body.data._id}/send`).set(bearer(sup.token));
    expect(sent.status).toBe(200);
    expect(sent.body.data.status).toBe('sent');
    expect(sent.body.data.providerResponse.simulated).toBe(true);
    expect((await request(app).post(`/api/v1/admin/notifications/${notif.body.data._id}/cancel`).set(bearer(sup.token))).status).toBe(400);
    const scheduled = await request(app).post('/api/v1/admin/notifications').set(bearer(sup.token)).send({ title: 'Later', message: 'Scheduled', scheduledAt: '2999-01-01T00:00:00Z' });
    expect(scheduled.body.data.status).toBe('scheduled');
    expect((await request(app).post(`/api/v1/admin/notifications/${scheduled.body.data._id}/cancel`).set(bearer(sup.token))).body.data.status).toBe('cancelled');

    const logs = await request(app).get('/api/v1/admin/logs?module=notifications').set(bearer(sup.token));
    expect(logs.status).toBe(200);
    expect(logs.body.data.length).toBeGreaterThanOrEqual(3);
    expect(JSON.stringify(logs.body)).not.toContain('passwordHash');
    const stats = await request(app).get('/api/v1/admin/dashboard/stats').set(bearer(sup.token));
    expect(stats.body.data.lectures.published).toBe(1);
    const search = await request(app).get('/api/v1/public/search?q=featured');
    expect(search.status).toBe(200);
    expect(search.body.data.lectures).toHaveLength(1);
  });
});
