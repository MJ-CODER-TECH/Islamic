'use strict';

process.env.RATE_LIMIT_LOGIN_MAX = '10';
process.env.RATE_LIMIT_PASSWORD_RESET_MAX = '5';

const { app, request, connect, clearDatabase, disconnect } = require('./helpers');

beforeAll(connect);
beforeEach(clearDatabase);
afterAll(disconnect);

describe('Rate limiting', () => {
  test('password reset endpoint is rate limited with a standard 429 body', async () => {
    let last;
    for (let i = 0; i < 6; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      last = await request(app).post('/api/v1/auth/forgot-password').send({ email: 'someone@test.local' });
      if (i < 5) expect(last.status).toBe(200);
    }
    expect(last.status).toBe(429);
    expect(last.body).toEqual(expect.objectContaining({ success: false, code: 'RATE_LIMITED' }));
    expect(last.headers['ratelimit-limit'] || last.headers['ratelimit']).toBeDefined();
  });

  test('login limiter counts failed attempts only', async () => {
    const responses = [];
    for (let i = 0; i < 11; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      responses.push(await request(app).post('/api/v1/auth/login').send({ email: 'nobody@test.local', password: 'Wrong12345' }));
    }
    expect(responses.slice(0, 10).every((r) => r.status === 401)).toBe(true);
    expect(responses[10].status).toBe(429);
  });
});
