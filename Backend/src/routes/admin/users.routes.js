'use strict';

const express = require('express');
const validate = require('../../middlewares/validate.middleware');
const { requirePermission } = require('../../middlewares/auth.middleware');
const { adminUserController: c } = require('../../controllers');
const { adminUser: v, common } = require('../../validators');
const { PERMISSIONS: P } = require('../../constants/permissions');

const router = express.Router();

router.get('/', requirePermission(P.USERS_READ), validate(v.list), c.list);
router.post('/', requirePermission(P.USERS_CREATE), validate(v.create), c.create);
router.get('/:id', requirePermission(P.USERS_READ), validate(common.idParam()), c.getById);
router.put('/:id', requirePermission(P.USERS_UPDATE), validate([...common.idParam(), ...v.update]), c.update);
router.patch('/:id', requirePermission(P.USERS_UPDATE), validate([...common.idParam(), ...v.update]), c.update);
router.post('/:id/suspend', requirePermission(P.USERS_UPDATE), validate(common.idParam()), c.suspend);
router.post('/:id/activate', requirePermission(P.USERS_UPDATE), validate(common.idParam()), c.activate);
router.post('/:id/reset-password', requirePermission(P.USERS_UPDATE), validate([...common.idParam(), ...v.resetPassword]), c.resetPassword);
router.delete('/:id', requirePermission(P.USERS_DELETE), validate(common.idParam()), c.remove);

module.exports = router;
