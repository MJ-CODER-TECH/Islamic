'use strict';

const { app, request, connect, clearDatabase, disconnect, authAs, bearer } = require('./helpers');
const { Ayah } = require('../src/models');

beforeAll(connect);
beforeEach(clearDatabase);
afterAll(disconnect);

// Placeholder test data only: no real Quran text is used.
const surahPayload = { number: 1, arabicName: 'PLACEHOLDER-AR', transliteration: 'Placeholder Surah', englishName: 'Placeholder', revelationType: 'meccan', totalAyahs: 7 };

describe('Quran module', () => {
  test('surah + ayah CRUD with duplicate protection and cascading delete', async () => {
    const { token } = await authAs('content_manager');
    const created = await request(app).post('/api/v1/admin/quran/surahs').set(bearer(token)).send(surahPayload);
    expect(created.status).toBe(201);
    expect(created.body.data.order).toBe(1);
    const surahId = created.body.data._id;

    expect((await request(app).post('/api/v1/admin/quran/surahs').set(bearer(token)).send(surahPayload)).status).toBe(409);
    expect((await request(app).post('/api/v1/admin/quran/surahs').set(bearer(token)).send({ ...surahPayload, number: 200 })).status).toBe(422);

    const ayah = await request(app).post('/api/v1/admin/quran/ayahs').set(bearer(token)).send({ surahId, ayahNumber: 1, arabicText: 'PLACEHOLDER-AYAH-TEXT', translation: 'placeholder translation' });
    expect(ayah.status).toBe(201);
    expect((await request(app).post('/api/v1/admin/quran/ayahs').set(bearer(token)).send({ surahId, ayahNumber: 1, arabicText: 'dup' })).status).toBe(409);
    expect((await request(app).post('/api/v1/admin/quran/ayahs').set(bearer(token)).send({ surahId, ayahNumber: 99, arabicText: 'too many' })).status).toBe(422);

    const list = await request(app).get(`/api/v1/admin/quran/surahs/${surahId}/ayahs`).set(bearer(token));
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.meta.surah.number).toBe(1);

    const upd = await request(app).put(`/api/v1/admin/quran/ayahs/${ayah.body.data._id}`).set(bearer(token)).send({ status: 'published' });
    expect(upd.body.data.status).toBe('published');

    const get = await request(app).get(`/api/v1/admin/quran/surahs/${surahId}`).set(bearer(token));
    expect(get.body.data.ayahCount).toBe(1);

    const del = await request(app).delete(`/api/v1/admin/quran/surahs/${surahId}`).set(bearer(token));
    expect(del.status).toBe(200);
    expect(await Ayah.countDocuments({})).toBe(0);
  });

  test('public Quran endpoints expose only published data and support surah numbers', async () => {
    const { token } = await authAs('content_manager');
    const draft = await request(app).post('/api/v1/admin/quran/surahs').set(bearer(token)).send(surahPayload);
    const published = await request(app).post('/api/v1/admin/quran/surahs').set(bearer(token)).send({ ...surahPayload, number: 2, transliteration: 'Second Placeholder', status: 'published', totalAyahs: 10 });
    await request(app).post('/api/v1/admin/quran/ayahs').set(bearer(token)).send({ surahId: published.body.data._id, ayahNumber: 1, arabicText: 'P1', status: 'published' });
    await request(app).post('/api/v1/admin/quran/ayahs').set(bearer(token)).send({ surahId: published.body.data._id, ayahNumber: 2, arabicText: 'P2' });

    const list = await request(app).get('/api/v1/quran/surahs');
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0].createdBy).toBeUndefined();

    expect((await request(app).get(`/api/v1/quran/surahs/${draft.body.data._id}`)).status).toBe(404);
    const byNumber = await request(app).get('/api/v1/quran/surahs/2');
    expect(byNumber.status).toBe(200);
    expect(byNumber.body.data.ayahCount).toBe(1);

    const ayahs = await request(app).get('/api/v1/quran/surahs/2/ayahs');
    expect(ayahs.body.data).toHaveLength(1);
    const search = await request(app).get('/api/v1/quran/surahs?q=second');
    expect(search.body.data).toHaveLength(1);
    expect((await request(app).get('/api/v1/quran/surahs/abc')).status).toBe(422);
  });

  test('Quran PDF metadata: single active version + public endpoint', async () => {
    const { token } = await authAs('super_admin');
    expect((await request(app).get('/api/v1/quran/pdf')).status).toBe(404);
    const v1 = await request(app).post('/api/v1/admin/quran/pdf').set(bearer(token)).send({ title: 'Quran PDF', version: '1.0.0', fileUrl: 'https://cdn.example.org/quran-v1.pdf', fileSize: 1024, checksum: 'abc', isActive: true });
    expect(v1.status).toBe(201);
    const v2 = await request(app).post('/api/v1/admin/quran/pdf').set(bearer(token)).send({ title: 'Quran PDF', version: '2.0.0', fileUrl: 'https://cdn.example.org/quran-v2.pdf', isActive: true });
    expect(v2.status).toBe(201);
    const pub = await request(app).get('/api/v1/quran/pdf');
    expect(pub.status).toBe(200);
    expect(pub.body.data.version).toBe('2.0.0');
    expect(pub.body.data.uploadedBy).toBeUndefined();

    const list = await request(app).get('/api/v1/admin/quran/pdf?isActive=true').set(bearer(token));
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0]._id).toBe(v2.body.data._id);

    const invalid = await request(app).post('/api/v1/admin/quran/pdf').set(bearer(token)).send({ title: 'x', version: '3', fileUrl: 'not-a-url', mimeType: 'text/html' });
    expect(invalid.status).toBe(422);

    const reactivate = await request(app).put(`/api/v1/admin/quran/pdf/${v1.body.data._id}`).set(bearer(token)).send({ isActive: true });
    expect(reactivate.status).toBe(200);
    expect((await request(app).get('/api/v1/quran/pdf')).body.data.version).toBe('1.0.0');
    expect((await request(app).delete(`/api/v1/admin/quran/pdf/${v2.body.data._id}`).set(bearer(token))).status).toBe(200);
  });

  test('editors can read but not create Quran data', async () => {
    const { token } = await authAs('editor');
    expect((await request(app).get('/api/v1/admin/quran/surahs').set(bearer(token))).status).toBe(200);
    expect((await request(app).post('/api/v1/admin/quran/surahs').set(bearer(token)).send(surahPayload)).status).toBe(403);
  });
});
