'use strict';

const { app, request, connect, clearDatabase, disconnect, authAs, bearer } = require('./helpers');

beforeAll(connect);
beforeEach(clearDatabase);
afterAll(disconnect);

const iso = (offsetDays) => new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000).toISOString();

describe('Events', () => {
  test('CRUD, date validation, upcoming/past queries and cancel', async () => {
    const { token } = await authAs('event_manager');
    const bad = await request(app).post('/api/v1/admin/events').set(bearer(token)).send({ title: 'Bad', startDate: iso(5), endDate: iso(1) });
    expect(bad.status).toBe(422);
    expect(bad.body.errors[0].field).toBe('endDate');
    const badTime = await request(app).post('/api/v1/admin/events').set(bearer(token)).send({ title: 'Bad', startDate: iso(5), startTime: '25:99' });
    expect(badTime.status).toBe(422);

    const upcoming = await request(app).post('/api/v1/admin/events').set(bearer(token)).send({ title: 'Annual Ijtema', startDate: iso(10), endDate: iso(12), startTime: '18:30', city: 'Sample City', status: 'published', registrationUrl: 'https://example.org/register' });
    expect(upcoming.status).toBe(201);
    const past = await request(app).post('/api/v1/admin/events').set(bearer(token)).send({ title: 'Past Gathering', startDate: iso(-20), endDate: iso(-19), status: 'published' });
    const draft = await request(app).post('/api/v1/admin/events').set(bearer(token)).send({ title: 'Draft Event', startDate: iso(3) });
    expect(draft.body.data.status).toBe('draft');

    const pubUpcoming = await request(app).get('/api/v1/public/events/upcoming');
    expect(pubUpcoming.body.data.map((e) => e.title)).toEqual(['Annual Ijtema']);
    const pubPast = await request(app).get('/api/v1/public/events/past');
    expect(pubPast.body.data.map((e) => e.title)).toEqual(['Past Gathering']);
    const all = await request(app).get('/api/v1/public/events');
    expect(all.body.meta.total).toBe(2);
    const byCity = await request(app).get('/api/v1/public/events?city=Sample%20City&timeframe=upcoming');
    expect(byCity.body.meta.total).toBe(1);
    const range = await request(app).get(`/api/v1/public/events?from=${iso(-30)}&to=${iso(-1)}`);
    expect(range.body.meta.total).toBe(1);

    const adminDrafts = await request(app).get('/api/v1/admin/events?status=draft').set(bearer(token));
    expect(adminDrafts.body.data).toHaveLength(1);

    const upd = await request(app).put(`/api/v1/admin/events/${upcoming.body.data._id}`).set(bearer(token)).send({ endDate: iso(1) });
    expect(upd.status).toBe(422);
    const cancel = await request(app).post(`/api/v1/admin/events/${upcoming.body.data._id}/cancel`).set(bearer(token));
    expect(cancel.body.data.status).toBe('cancelled');
    const bySlug = await request(app).get('/api/v1/public/events/annual-ijtema');
    expect(bySlug.status).toBe(200);
    expect(bySlug.body.data.status).toBe('cancelled');

    expect((await request(app).delete(`/api/v1/admin/events/${past.body.data._id}`).set(bearer(token))).status).toBe(200);
    expect((await request(app).get('/api/v1/public/events/past')).body.data).toHaveLength(0);
  });
});
