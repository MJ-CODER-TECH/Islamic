'use strict';

const express = require('express');
const { publicRouter, appRouter } = require('./public.routes');

const router = express.Router();

router.use('/auth', require('./auth.routes'));
router.use('/admin', require('./admin'));
router.use('/public', publicRouter);
router.use('/app', appRouter);
router.use('/quran', require('./quran.routes'));

module.exports = router;
