'use strict';

const express = require('express');
const validate = require('../middlewares/validate.middleware');
const { requireAuth } = require('../middlewares/auth.middleware');
const { loginLimiter, passwordResetLimiter } = require('../middlewares/rateLimit.middleware');
const { authController } = require('../controllers');
const { auth: v } = require('../validators');

const router = express.Router();

router.post('/login', loginLimiter, validate(v.login), authController.login);
router.post('/refresh', validate(v.refresh), authController.refresh);
router.post('/logout', validate(v.logout), (req, res, next) => (req.get('authorization') ? requireAuth(req, res, next) : next()), authController.logout);
router.post('/forgot-password', passwordResetLimiter, validate(v.forgotPassword), authController.forgotPassword);
router.post('/reset-password', passwordResetLimiter, validate(v.resetPassword), authController.resetPassword);
router.get('/me', requireAuth, authController.me);
router.post('/change-password', requireAuth, validate(v.changePassword), authController.changePassword);

module.exports = router;
