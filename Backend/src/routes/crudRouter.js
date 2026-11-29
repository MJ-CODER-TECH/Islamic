'use strict';

const express = require('express');
const validate = require('../middlewares/validate.middleware');
const { requirePermission } = require('../middlewares/auth.middleware');
const { idParam } = require('../validators/common.validators');

/**
 * Builds a standard admin CRUD router:
 *   GET /, POST /, GET /:id, PUT|PATCH /:id, DELETE /:id, POST /:id/publish|unpublish|archive
 * `permissions` = { read, create, update, delete, publish }
 * `extend(router)` may register module specific routes before the generic ones.
 */
const createCrudRouter = ({ controller, validators, permissions, publishable = true, extend }) => {
  const router = express.Router();
  if (typeof extend === 'function') extend(router);

  router.get('/', requirePermission(permissions.read), validate(validators.list), controller.list);
  router.post('/', requirePermission(permissions.create), validate(validators.create), controller.create);
  router.get('/:id', requirePermission(permissions.read), validate(idParam()), controller.getById);
  router.put('/:id', requirePermission(permissions.update), validate([...idParam(), ...validators.update]), controller.update);
  router.patch('/:id', requirePermission(permissions.update), validate([...idParam(), ...validators.update]), controller.update);
  router.delete('/:id', requirePermission(permissions.delete), validate(idParam()), controller.remove);

  if (publishable) {
    const publishPermission = permissions.publish || permissions.update;
    router.post('/:id/publish', requirePermission(publishPermission), validate(idParam()), controller.publish);
    router.post('/:id/unpublish', requirePermission(publishPermission), validate(idParam()), controller.unpublish);
    router.post('/:id/archive', requirePermission(publishPermission), validate(idParam()), controller.archive);
  }
  return router;
};

module.exports = createCrudRouter;
