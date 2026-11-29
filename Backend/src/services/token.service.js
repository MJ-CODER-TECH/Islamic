'use strict';

const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { sha256, randomId, durationToMs } = require('../utils/crypto');

const baseOptions = { issuer: config.jwt.issuer, audience: config.jwt.audience, algorithm: 'HS256' };
const verifyOptions = { issuer: config.jwt.issuer, audience: config.jwt.audience, algorithms: ['HS256'] };

const signAccessToken = (admin) =>
  jwt.sign(
    { sub: String(admin._id), role: admin.role, ver: admin.tokenVersion || 0, type: 'access' },
    config.jwt.accessSecret,
    { ...baseOptions, expiresIn: config.jwt.accessExpiresIn, jwtid: randomId() }
  );

const signRefreshToken = (admin, { family, jti = randomId() }) =>
  jwt.sign(
    { sub: String(admin._id), family, type: 'refresh' },
    config.jwt.refreshSecret,
    { ...baseOptions, expiresIn: config.jwt.refreshExpiresIn, jwtid: jti }
  );

const verifyAccessToken = (token) => jwt.verify(token, config.jwt.accessSecret, verifyOptions);
const verifyRefreshToken = (token) => jwt.verify(token, config.jwt.refreshSecret, verifyOptions);

const hashToken = (token) => sha256(token);
const accessTokenTtlSeconds = () => Math.floor(durationToMs(config.jwt.accessExpiresIn) / 1000);
const refreshTokenTtlMs = () => durationToMs(config.jwt.refreshExpiresIn);

module.exports = { signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken, hashToken, accessTokenTtlSeconds, refreshTokenTtlMs };
