'use strict';

const config = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const requestContext = require('../utils/requestContext');
const authService = require('../services/auth.service');
const tokenService = require('../services/token.service');

const cookieOptions = () => ({
  httpOnly: true,
  secure: config.cookie.secure,
  sameSite: config.cookie.sameSite,
  signed: true,
  domain: config.cookie.domain,
  path: `${config.apiPrefix}/auth`,
  maxAge: tokenService.refreshTokenTtlMs(),
});

const setRefreshCookie = (res, token) => res.cookie(config.cookie.refreshTokenName, token, cookieOptions());
const clearRefreshCookie = (res) => res.clearCookie(config.cookie.refreshTokenName, { ...cookieOptions(), maxAge: undefined });

const readRefreshToken = (req) => {
  if (req.body && typeof req.body.refreshToken === 'string') return req.body.refreshToken;
  if (req.signedCookies && req.signedCookies[config.cookie.refreshTokenName]) return req.signedCookies[config.cookie.refreshTokenName];
  return null;
};

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body, requestContext(req));
  setRefreshCookie(res, result.refreshToken);
  sendSuccess(res, { message: 'Login successful', data: result });
});

const refresh = asyncHandler(async (req, res) => {
  const result = await authService.refresh(readRefreshToken(req), requestContext(req));
  setRefreshCookie(res, result.refreshToken);
  sendSuccess(res, { message: 'Token refreshed', data: result });
});

const logout = asyncHandler(async (req, res) => {
  await authService.logout({ refreshToken: readRefreshToken(req), admin: req.admin, allDevices: Boolean(req.body && req.body.allDevices) }, requestContext(req));
  clearRefreshCookie(res);
  sendSuccess(res, { message: 'Logged out successfully', data: null });
});

const me = asyncHandler(async (req, res) => {
  sendSuccess(res, { data: await authService.getProfile(req.admin._id) });
});

const forgotPassword = asyncHandler(async (req, res) => {
  await authService.forgotPassword(req.body.email, requestContext(req));
  sendSuccess(res, { message: 'If an account exists for this email, password reset instructions have been sent', data: null });
});

const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body, requestContext(req));
  clearRefreshCookie(res);
  sendSuccess(res, { message: 'Password has been reset. Please login with your new password', data: null });
});

const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changePassword(req.admin._id, req.body, requestContext(req));
  setRefreshCookie(res, result.refreshToken);
  sendSuccess(res, { message: 'Password changed successfully', data: result });
});

module.exports = { login, refresh, logout, me, forgotPassword, resetPassword, changePassword };
