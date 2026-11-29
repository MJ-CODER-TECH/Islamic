"use strict";

const express = require("express");
const validate = require("../../middlewares/validate.middleware");
const { requirePermission } = require("../../middlewares/auth.middleware");
const { quranController: c } = require("../../controllers");
const { quran: v, common } = require("../../validators");
const { PERMISSIONS: P } = require("../../constants/permissions");

const router = express.Router();

// Quran PDF metadata
router.get(
  "/pdf",
  requirePermission(P.QURAN_READ),
  validate(v.pdfList),
  c.listPdfs,
);
router.post(
  "/pdf",
  requirePermission(P.QURAN_CREATE),
  validate(v.pdfCreate),
  c.createPdf,
);
router.get(
  "/pdf/:id",
  requirePermission(P.QURAN_READ),
  validate(common.idParam()),
  c.getPdf,
);
router.put(
  "/pdf/:id",
  requirePermission(P.QURAN_UPDATE),
  validate([...common.idParam(), ...v.pdfUpdate]),
  c.updatePdf,
);
router.delete(
  "/pdf/:id",
  requirePermission(P.QURAN_DELETE),
  validate(common.idParam()),
  c.deletePdf,
);

// Surahs
router.get(
  "/surahs",
  requirePermission(P.QURAN_READ),
  validate(v.surahList),
  c.listSurahs,
);
router.post(
  "/surahs",
  requirePermission(P.QURAN_CREATE),
  validate(v.surahCreate),
  c.createSurah,
);
router.get(
  "/surahs/:id",
  requirePermission(P.QURAN_READ),
  validate(common.idParam()),
  c.getSurah,
);
router.put(
  "/surahs/:id",
  requirePermission(P.QURAN_UPDATE),
  validate([...common.idParam(), ...v.surahUpdate]),
  c.updateSurah,
);
router.delete(
  "/surahs/:id",
  requirePermission(P.QURAN_DELETE),
  validate(common.idParam()),
  c.deleteSurah,
);
router.get(
  "/surahs/:id/ayahs",
  requirePermission(P.QURAN_READ),
  validate([...common.idParam(), ...v.ayahList]),
  c.listAyahs,
);

// Ayahs
router.post(
  "/ayahs",
  requirePermission(P.QURAN_CREATE),
  validate(v.ayahCreate),
  c.createAyah,
);
router.get(
  "/ayahs/:id",
  requirePermission(P.QURAN_READ),
  validate(common.idParam()),
  c.getAyah,
);
router.put(
  "/ayahs/:id",
  requirePermission(P.QURAN_UPDATE),
  validate([...common.idParam(), ...v.ayahUpdate]),
  c.updateAyah,
);
router.delete(
  "/ayahs/:id",
  requirePermission(P.QURAN_DELETE),
  validate(common.idParam()),
  c.deleteAyah,
);

module.exports = router;
