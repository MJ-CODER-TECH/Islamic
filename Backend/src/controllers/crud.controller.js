'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendCreated } = require('../utils/apiResponse');
const requestContext = require('../utils/requestContext');

/** Builds thin admin CRUD handlers around a CrudService instance. */
const createCrudController = (service) => ({
  list: asyncHandler(async (req, res) => {
    const { items, meta } = await service.list(req.query);
    sendSuccess(res, { data: items, meta });
  }),
  getById: asyncHandler(async (req, res) => {
    sendSuccess(res, { data: await service.getById(req.params.id) });
  }),
  create: asyncHandler(async (req, res) => {
    sendCreated(res, { message: `${service.resourceName} created successfully`, data: await service.create(req.body, req.admin, requestContext(req)) });
  }),
  update: asyncHandler(async (req, res) => {
    sendSuccess(res, { message: `${service.resourceName} updated successfully`, data: await service.update(req.params.id, req.body, req.admin, requestContext(req)) });
  }),
  remove: asyncHandler(async (req, res) => {
    const doc = await service.remove(req.params.id, req.admin, requestContext(req));
    sendSuccess(res, { message: `${service.resourceName} deleted successfully`, data: { _id: doc._id } });
  }),
  publish: asyncHandler(async (req, res) => {
    sendSuccess(res, { message: `${service.resourceName} published`, data: await service.publish(req.params.id, req.admin, requestContext(req)) });
  }),
  unpublish: asyncHandler(async (req, res) => {
    sendSuccess(res, { message: `${service.resourceName} unpublished`, data: await service.unpublish(req.params.id, req.admin, requestContext(req)) });
  }),
  archive: asyncHandler(async (req, res) => {
    sendSuccess(res, { message: `${service.resourceName} archived`, data: await service.archive(req.params.id, req.admin, requestContext(req)) });
  }),
});

/** Read-only handlers for public / mobile clients (published data only). */
const createPublicController = (service) => ({
  list: asyncHandler(async (req, res) => {
    const { items, meta } = await service.list(req.query, { publicOnly: true });
    sendSuccess(res, { data: items, meta });
  }),
  getBySlug: asyncHandler(async (req, res) => {
    sendSuccess(res, { data: await service.getBySlug(req.params.slug, { publicOnly: true }) });
  }),
  getById: asyncHandler(async (req, res) => {
    sendSuccess(res, { data: await service.getById(req.params.id, { publicOnly: true }) });
  }),
});

module.exports = { createCrudController, createPublicController };
