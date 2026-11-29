'use strict';

const { body } = require('express-validator');
const { email, password } = require('./common.validators');

const login = [
  email('email'),
  body('password').exists({ checkFalsy: true }).withMessage('password is required').isString().isLength({ min: 1, max: 128 }),
];

const refresh = [body('refreshToken').optional().isString().isLength({ min: 20, max: 2048 }).withMessage('Invalid refresh token')];

const logout = [
  body('refreshToken').optional().isString().isLength({ min: 20, max: 2048 }),
  body('allDevices').optional().isBoolean({ strict: true }),
];

const forgotPassword = [email('email')];

const resetPassword = [
  body('token').exists({ checkFalsy: true }).withMessage('token is required').isString().isLength({ min: 32, max: 256 }).withMessage('Invalid token'),
  password('newPassword'),
];

const changePassword = [
  body('currentPassword').exists({ checkFalsy: true }).withMessage('currentPassword is required').isString().isLength({ max: 128 }),
  password('newPassword'),
];

module.exports = { login, refresh, logout, forgotPassword, resetPassword, changePassword };
