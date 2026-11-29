'use strict';

const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../../src/app');
const { AdminUser } = require('../../src/models');

const PASSWORD = 'Password123!';

const { ensureIndexes } = require('../../src/config/database');

const connect = async () => {
  if (mongoose.connection.readyState === 0) await mongoose.connect(process.env.MONGODB_URI, { autoIndex: false });
  await ensureIndexes();
};

const clearDatabase = async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
};

const disconnect = async () => {
  await mongoose.disconnect();
};

const createAdmin = async ({ name = 'Test Admin', email, role = 'editor', permissions = [], status = 'active', password = PASSWORD } = {}) => {
  const passwordHash = await AdminUser.hashPassword(password);
  return AdminUser.create({ name, email: email || `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@test.local`, passwordHash, role, permissions, status });
};

const login = async (email, password = PASSWORD) => {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password });
  if (res.status !== 200) throw new Error(`Login failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body.data;
};

/** Creates an admin with the given role and returns { admin, token, refreshToken }. */
const authAs = async (role = 'super_admin', extra = {}) => {
  const admin = await createAdmin({ role, ...extra });
  const data = await login(admin.email, extra.password);
  return { admin, token: data.accessToken, refreshToken: data.refreshToken };
};

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

module.exports = { app, request, connect, clearDatabase, disconnect, createAdmin, login, authAs, bearer, PASSWORD };
