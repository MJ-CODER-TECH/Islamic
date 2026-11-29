'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendCreated } = require('../utils/apiResponse');
const requestContext = require('../utils/requestContext');
const adminUserService = require('../services/adminUser.service');
const { ADMIN_STATUS } = require('../constants/statuses');

const list = asyncHandler(async (req, res) => {
  const { items, meta } = await adminUserService.list(req.query);
  sendSuccess(res, { data: items, meta });
});
const getById = asyncHandler(async (req, res) => sendSuccess(res, { data: await adminUserService.getById(req.params.id) }));
const create = asyncHandler(async (req, res) => sendCreated(res, { message: 'Admin created successfully', data: await adminUserService.create(req.body, req.admin, requestContext(req)) }));
const update = asyncHandler(async (req, res) => sendSuccess(res, { message: 'Admin updated successfully', data: await adminUserService.update(req.params.id, req.body, req.admin, requestContext(req)) }));
const suspend = asyncHandler(async (req, res) => sendSuccess(res, { message: 'Admin suspended', data: await adminUserService.setStatus(req.params.id, ADMIN_STATUS.SUSPENDED, req.admin, requestContext(req)) }));
const activate = asyncHandler(async (req, res) => sendSuccess(res, { message: 'Admin activated', data: await adminUserService.setStatus(req.params.id, ADMIN_STATUS.ACTIVE, req.admin, requestContext(req)) }));
const resetPassword = asyncHandler(async (req, res) => {
  await adminUserService.resetPassword(req.params.id, req.body.newPassword, req.admin, requestContext(req));
  sendSuccess(res, { message: 'Password reset successfully. All sessions of this admin were revoked', data: null });
});
const remove = asyncHandler(async (req, res) => {
  const doc = await adminUserService.remove(req.params.id, req.admin, requestContext(req));
  sendSuccess(res, { message: 'Admin deleted successfully', data: { _id: doc._id } });
});

module.exports = { list, getById, create, update, suspend, activate, resetPassword, remove };
