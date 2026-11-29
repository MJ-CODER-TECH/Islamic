'use strict';

const { app, request, connect, clearDatabase, disconnect, createAdmin, authAs, bearer, PASSWORD } = require('./helpers');
const emailService = require('../src/services/email.service');
const { AdminUser, RefreshToken, AuditLog } = require('../src/models');

beforeAll(connect);
beforeEach(clearDatabase);
afterAll(disconnect);

describe('Authentication', () => {
  test('logs in with valid credentials and never exposes password hash', async () => {
    const admin = await createAdmin({ role: 'super_admin' });
    const res = await request(app).post('/api/v1/auth/login').send({ email: admin.email, password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.refreshToken).toBeDefined();
    expect(res.body.data.admin.passwordHash).toBeUndefined();
    expect(res.body.data.admin.email).toBe(admin.email);
    expect(res.headers['set-cookie'].join(';')).toMatch(/sdi_refresh_token=.*HttpOnly/);
    const logs = await AuditLog.find({ action: 'login' });
    expect(logs).toHaveLength(1);
  });

  test('rejects invalid credentials with 401 and identical message for unknown accounts', async () => {
    const admin = await createAdmin();
    const wrong = await request(app).post('/api/v1/auth/login').send({ email: admin.email, password: 'WrongPass123' });
    const unknown = await request(app).post('/api/v1/auth/login').send({ email: 'nobody@test.local', password: 'WrongPass123' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.message).toBe(unknown.body.message);
    const updated = await AdminUser.findById(admin._id);
    expect(updated.failedLoginAttempts).toBe(1);
  });

  test('locks the account after repeated failed attempts', async () => {
    const admin = await createAdmin();
    for (let i = 0; i < 5; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      await request(app).post('/api/v1/auth/login').send({ email: admin.email, password: 'WrongPass123' });
    }
    const locked = await request(app).post('/api/v1/auth/login').send({ email: admin.email, password: PASSWORD });
    expect(locked.status).toBe(423);
    const updated = await AdminUser.findById(admin._id);
    expect(updated.lockedUntil.getTime()).toBeGreaterThan(Date.now());
  });

  test('validates the login payload', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'not-an-email' });
    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({ success: false, message: 'Validation failed' });
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  test('suspended admins cannot login', async () => {
    const admin = await createAdmin({ status: 'suspended' });
    const res = await request(app).post('/api/v1/auth/login').send({ email: admin.email, password: PASSWORD });
    expect(res.status).toBe(403);
  });

  test('GET /me returns the profile and requires auth', async () => {
    const { token, admin } = await authAs('editor');
    const res = await request(app).get('/api/v1/auth/me').set(bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe(admin.email);
    expect(res.body.data.effectivePermissions).toContain('content.read');
    expect(res.body.data.passwordHash).toBeUndefined();
    const anon = await request(app).get('/api/v1/auth/me');
    expect(anon.status).toBe(401);
    expect(anon.body).toMatchObject({ success: false, message: 'Authentication required' });
    const bad = await request(app).get('/api/v1/auth/me').set(bearer('garbage.token.value'));
    expect(bad.status).toBe(401);
  });

  test('refresh rotates tokens and detects reuse of a rotated token', async () => {
    const { refreshToken } = await authAs('editor');
    const first = await request(app).post('/api/v1/auth/refresh').send({ refreshToken });
    expect(first.status).toBe(200);
    expect(first.body.data.refreshToken).not.toBe(refreshToken);
    expect(first.body.data.accessToken).toBeDefined();

    // Replaying the old token must fail and revoke the whole family.
    const replay = await request(app).post('/api/v1/auth/refresh').send({ refreshToken });
    expect(replay.status).toBe(401);
    const afterReuse = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: first.body.data.refreshToken });
    expect(afterReuse.status).toBe(401);
    const active = await RefreshToken.countDocuments({ revokedAt: null });
    expect(active).toBe(0);
  });

  test('refresh works via the HTTP-only cookie', async () => {
    const admin = await createAdmin();
    const loginRes = await request(app).post('/api/v1/auth/login').send({ email: admin.email, password: PASSWORD });
    const cookie = loginRes.headers['set-cookie'];
    const res = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie).send({});
    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeDefined();
  });

  test('logout revokes the refresh token', async () => {
    const { token, refreshToken } = await authAs('editor');
    const res = await request(app).post('/api/v1/auth/logout').set(bearer(token)).send({ refreshToken });
    expect(res.status).toBe(200);
    const again = await request(app).post('/api/v1/auth/refresh').send({ refreshToken });
    expect(again.status).toBe(401);
    expect(await AuditLog.countDocuments({ action: 'logout' })).toBe(1);
  });

  test('change-password invalidates old sessions and requires the current password', async () => {
    const { token, refreshToken } = await authAs('editor');
    const wrong = await request(app).post('/api/v1/auth/change-password').set(bearer(token)).send({ currentPassword: 'Nope12345', newPassword: 'NewPassword123' });
    expect(wrong.status).toBe(400);
    const weak = await request(app).post('/api/v1/auth/change-password').set(bearer(token)).send({ currentPassword: PASSWORD, newPassword: 'short' });
    expect(weak.status).toBe(422);
    const ok = await request(app).post('/api/v1/auth/change-password').set(bearer(token)).send({ currentPassword: PASSWORD, newPassword: 'NewPassword123' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.accessToken).toBeDefined();
    // old access token + old refresh token are now invalid
    expect((await request(app).get('/api/v1/auth/me').set(bearer(token))).status).toBe(401);
    expect((await request(app).post('/api/v1/auth/refresh').send({ refreshToken })).status).toBe(401);
    // new tokens work
    expect((await request(app).get('/api/v1/auth/me').set(bearer(ok.body.data.accessToken))).status).toBe(200);
  });

  test('forgot/reset password flow', async () => {
    const admin = await createAdmin();
    const spy = jest.spyOn(emailService, 'sendPasswordResetEmail');
    const forgot = await request(app).post('/api/v1/auth/forgot-password').send({ email: admin.email });
    expect(forgot.status).toBe(200);
    const unknown = await request(app).post('/api/v1/auth/forgot-password').send({ email: 'unknown@test.local' });
    expect(unknown.status).toBe(200);
    expect(unknown.body.message).toBe(forgot.body.message);
    expect(spy).toHaveBeenCalledTimes(1);
    const token = new URL(spy.mock.calls[0][0].resetUrl).searchParams.get('token');
    spy.mockRestore();

    const bad = await request(app).post('/api/v1/auth/reset-password').send({ token: 'x'.repeat(64), newPassword: 'ResetPass123' });
    expect(bad.status).toBe(400);
    const ok = await request(app).post('/api/v1/auth/reset-password').send({ token, newPassword: 'ResetPass123' });
    expect(ok.status).toBe(200);
    const reuse = await request(app).post('/api/v1/auth/reset-password').send({ token, newPassword: 'ResetPass456' });
    expect(reuse.status).toBe(400);
    const loginRes = await request(app).post('/api/v1/auth/login').send({ email: admin.email, password: 'ResetPass123' });
    expect(loginRes.status).toBe(200);
  });
});
