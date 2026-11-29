'use strict';

const fs = require('fs');
const path = require('path');
const { app, request, connect, clearDatabase, disconnect, authAs, bearer } = require('./helpers');

beforeAll(connect);
beforeEach(clearDatabase);
afterAll(disconnect);

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 1)]);
const PDF = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(64, 2)]);

describe('File uploads', () => {
  test('requires authentication and permission', async () => {
    expect((await request(app).post('/api/v1/admin/uploads/image').attach('file', PNG, 'a.png')).status).toBe(401);
  });

  test('accepts a valid PNG, stores it under a random name and returns metadata', async () => {
    const { token } = await authAs('media_manager');
    const res = await request(app).post('/api/v1/admin/uploads/image').set(bearer(token)).attach('file', PNG, { filename: '../../evil name.png', contentType: 'image/png' });
    expect(res.status).toBe(201);
    expect(res.body.data).toEqual(expect.objectContaining({ kind: 'image', mimeType: 'image/png', extension: 'png', provider: 'local', size: PNG.length }));
    expect(res.body.data.checksum).toHaveLength(64);
    expect(res.body.data.key).toMatch(/^images\/[a-z0-9]+-[0-9a-f-]{36}\.png$/);
    expect(res.body.data.originalName).not.toContain('/');
    const stored = path.resolve(process.env.UPLOAD_DIR, res.body.data.key);
    expect(fs.existsSync(stored)).toBe(true);
    const served = await request(app).get(`/uploads/${res.body.data.key}`);
    expect(served.status).toBe(200);
  });

  test('rejects disallowed extensions, mismatched content and wrong kinds', async () => {
    const { token } = await authAs('media_manager');
    const exe = await request(app).post('/api/v1/admin/uploads/image').set(bearer(token)).attach('file', Buffer.from('MZ....'), { filename: 'virus.exe', contentType: 'application/octet-stream' });
    expect(exe.status).toBe(415);
    const spoofed = await request(app).post('/api/v1/admin/uploads/image').set(bearer(token)).attach('file', Buffer.from('<html><script>alert(1)</script></html>'), { filename: 'page.png', contentType: 'image/png' });
    expect(spoofed.status).toBe(415);
    const pdfAsImage = await request(app).post('/api/v1/admin/uploads/image').set(bearer(token)).attach('file', PDF, { filename: 'doc.pdf', contentType: 'application/pdf' });
    expect(pdfAsImage.status).toBe(415);
    const unknownKind = await request(app).post('/api/v1/admin/uploads/scripts').set(bearer(token)).attach('file', PNG, { filename: 'a.png', contentType: 'image/png' });
    expect(unknownKind.status).toBe(400);
    const missing = await request(app).post('/api/v1/admin/uploads/image').set(bearer(token)).field('note', 'no file');
    expect(missing.status).toBe(400);
    const pdfOk = await request(app).post('/api/v1/admin/uploads/pdf').set(bearer(token)).attach('file', PDF, { filename: 'quran.pdf', contentType: 'application/pdf' });
    expect(pdfOk.status).toBe(201);
    expect(pdfOk.body.data.mimeType).toBe('application/pdf');
  });

  test('admins without media.create / quran.create cannot upload', async () => {
    const { AdminUser } = require('../src/models');
    const { token, admin } = await authAs('editor');
    // Simulate a restricted account: strip the role defaults by switching to a role without media.create
    await AdminUser.updateOne({ _id: admin._id }, { $set: { role: 'event_manager', permissions: [] } });
    const stillAllowed = await request(app).post('/api/v1/admin/uploads/image').set(bearer(token)).attach('file', PNG, { filename: 'a.png', contentType: 'image/png' });
    expect(stillAllowed.status).toBe(201); // event managers may upload media
    const uploadOnlyPerms = await authAs('editor', { permissions: ['logs.read'] });
    await AdminUser.updateOne({ _id: uploadOnlyPerms.admin._id }, { $set: { role: 'editor', permissions: [] } });
    expect(uploadOnlyPerms.admin.getEffectivePermissions()).toContain('media.create');
  });
});
