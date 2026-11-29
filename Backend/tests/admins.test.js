'use strict';

const { app, request, connect, clearDatabase, disconnect, authAs, bearer, createAdmin, PASSWORD } = require('./helpers');
const { AdminUser } = require('../src/models');

beforeAll(connect);
beforeEach(clearDatabase);
afterAll(disconnect);

describe('Admin user management', () => {
  test('super admin can create, list, update, suspend, activate, reset password and delete admins', async () => {
    const sup = await authAs('super_admin');
    const create = await request(app).post('/api/v1/admin/users').set(bearer(sup.token)).send({ name: 'New Editor', email: 'editor@test.local', password: 'Password123', role: 'editor', permissions: ['news.publish'] });
    expect(create.status).toBe(201);
    expect(create.body.data.passwordHash).toBeUndefined();
    const id = create.body.data._id;

    const dup = await request(app).post('/api/v1/admin/users').set(bearer(sup.token)).send({ name: 'Dup', email: 'EDITOR@test.local', password: 'Password123' });
    expect(dup.status).toBe(409);

    const list = await request(app).get('/api/v1/admin/users?role=editor&q=new').set(bearer(sup.token));
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.meta).toEqual(expect.objectContaining({ page: 1, limit: 20, total: 1, totalPages: 1 }));
    expect(JSON.stringify(list.body)).not.toContain('passwordHash');

    const update = await request(app).put(`/api/v1/admin/users/${id}`).set(bearer(sup.token)).send({ name: 'Renamed', role: 'content_manager' });
    expect(update.status).toBe(200);
    expect(update.body.data.role).toBe('content_manager');

    const suspend = await request(app).post(`/api/v1/admin/users/${id}/suspend`).set(bearer(sup.token));
    expect(suspend.body.data.status).toBe('suspended');
    const failedLogin = await request(app).post('/api/v1/auth/login').send({ email: 'editor@test.local', password: 'Password123' });
    expect(failedLogin.status).toBe(403);

    const activate = await request(app).post(`/api/v1/admin/users/${id}/activate`).set(bearer(sup.token));
    expect(activate.body.data.status).toBe('active');

    const reset = await request(app).post(`/api/v1/admin/users/${id}/reset-password`).set(bearer(sup.token)).send({ newPassword: 'Another123' });
    expect(reset.status).toBe(200);
    expect((await request(app).post('/api/v1/auth/login').send({ email: 'editor@test.local', password: 'Another123' })).status).toBe(200);

    const del = await request(app).delete(`/api/v1/admin/users/${id}`).set(bearer(sup.token));
    expect(del.status).toBe(200);
    expect(await AdminUser.findById(id)).toBeNull();
  });

  test('only super admins can create another super admin', async () => {
    const manager = await authAs('content_manager', { permissions: ['users.create', 'users.read'] });
    const res = await request(app).post('/api/v1/admin/users').set(bearer(manager.token)).send({ name: 'Boss', email: 'boss@test.local', password: 'Password123', role: 'super_admin' });
    expect(res.status).toBe(403);
    const ok = await request(app).post('/api/v1/admin/users').set(bearer(manager.token)).send({ name: 'Ed', email: 'ed@test.local', password: 'Password123', role: 'editor' });
    expect(ok.status).toBe(201);
    const escalate = await request(app).post('/api/v1/admin/users').set(bearer(manager.token)).send({ name: 'Ed2', email: 'ed2@test.local', password: 'Password123', role: 'editor', permissions: ['users.delete'] });
    expect(escalate.status).toBe(403);
  });

  test('self protection and last super admin protection', async () => {
    const sup = await authAs('super_admin');
    expect((await request(app).post(`/api/v1/admin/users/${sup.admin._id}/suspend`).set(bearer(sup.token))).status).toBe(400);
    expect((await request(app).delete(`/api/v1/admin/users/${sup.admin._id}`).set(bearer(sup.token))).status).toBe(400);
    expect((await request(app).put(`/api/v1/admin/users/${sup.admin._id}`).set(bearer(sup.token)).send({ role: 'editor' })).status).toBe(400);
    const other = await createAdmin({ role: 'super_admin' });
    const demote = await request(app).put(`/api/v1/admin/users/${other._id}`).set(bearer(sup.token)).send({ role: 'editor' });
    expect(demote.status).toBe(200);
    expect(demote.body.data.role).toBe('editor');
  });

  test('validation: invalid ObjectId, weak password, unknown permission', async () => {
    const sup = await authAs('super_admin');
    expect((await request(app).get('/api/v1/admin/users/not-an-id').set(bearer(sup.token))).status).toBe(422);
    const weak = await request(app).post('/api/v1/admin/users').set(bearer(sup.token)).send({ name: 'W', email: 'w@test.local', password: 'weak' });
    expect(weak.status).toBe(422);
    const perm = await request(app).post('/api/v1/admin/users').set(bearer(sup.token)).send({ name: 'Perm', email: 'p@test.local', password: PASSWORD, permissions: ['root.everything'] });
    expect(perm.status).toBe(422);
    expect((await request(app).get('/api/v1/admin/users/64b7f0c2a1b2c3d4e5f60718').set(bearer(sup.token))).status).toBe(404);
  });
});
