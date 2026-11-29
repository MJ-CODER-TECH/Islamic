'use strict';

const { body } = require('express-validator');
const { str, email, password, enumField, listQuery } = require('./common.validators');
const { ROLE_VALUES } = require('../constants/roles');
const { ALL_PERMISSIONS } = require('../constants/permissions');
const { ADMIN_STATUS_VALUES } = require('../constants/statuses');

const permissions = [
  body('permissions').optional().isArray({ max: ALL_PERMISSIONS.length }).withMessage('permissions must be an array'),
  body('permissions.*').isIn(ALL_PERMISSIONS).withMessage('Unknown permission'),
];

const list = listQuery(['role', 'status']);

const create = [
  str('name', { required: true, min: 2, max: 100 }),
  email('email'),
  password('password'),
  enumField('role', ROLE_VALUES),
  enumField('status', ADMIN_STATUS_VALUES),
  ...permissions,
];

const update = [
  str('name', { min: 2, max: 100 }),
  email('email', { required: false }),
  enumField('role', ROLE_VALUES),
  enumField('status', ADMIN_STATUS_VALUES),
  ...permissions,
];

const resetPassword = [password('newPassword')];

module.exports = { list, create, update, resetPassword };
