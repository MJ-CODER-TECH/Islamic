'use strict';

const express = require('express');

const validate = require('../middlewares/validate.middleware');
const { publicLimiter } = require('../middlewares/rateLimit.middleware');

const { quranController: c } = require('../controllers');
const { quran: v } = require('../validators');

const router = express.Router();

router.use(publicLimiter);

// ============================================================
// Quran PDF
// ============================================================

router.get(
  '/pdf',
  c.publicPdf
);

// ============================================================
// Surah list
//
// GET /api/v1/quran/surahs
// ============================================================

router.get(
  '/surahs',
  validate(v.surahList),
  c.publicSurahs
);

// ============================================================
// Single Surah
//
// GET /api/v1/quran/surahs/:id
//
// IMPORTANT:
// :id is the PUBLIC SURAH NUMBER.
// Example:
// /surahs/1
// /surahs/2
// /surahs/114
// ============================================================

router.get(
  '/surahs/:id',
  validate(v.surahIdParam),
  c.publicSurah
);

// ============================================================
// Surah Ayahs
//
// GET /api/v1/quran/surahs/:id/ayahs
//
// IMPORTANT:
// :id is the PUBLIC SURAH NUMBER.
// Example:
// /surahs/1/ayahs
//
// Do NOT use ayahList here if ayahList expects
// req.params.surahId.
// ============================================================

router.get(
  '/surahs/:id/ayahs',
  validate(v.ayahList),
  c.publicAyahs
);

module.exports = router;