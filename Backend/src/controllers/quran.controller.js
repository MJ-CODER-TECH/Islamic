'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, sendCreated } = require('../utils/apiResponse');
const requestContext = require('../utils/requestContext');
const quranService = require('../services/quran.service');

const ctx = requestContext;

module.exports = {
  // Admin: PDF
  listPdfs: asyncHandler(async (req, res) => { const { items, meta } = await quranService.listPdfs(req.query); sendSuccess(res, { data: items, meta }); }),
  getPdf: asyncHandler(async (req, res) => sendSuccess(res, { data: await quranService.getPdf(req.params.id) })),
  createPdf: asyncHandler(async (req, res) => sendCreated(res, { message: 'Quran PDF created', data: await quranService.createPdf(req.body, req.admin, ctx(req)) })),
  updatePdf: asyncHandler(async (req, res) => sendSuccess(res, { message: 'Quran PDF updated', data: await quranService.updatePdf(req.params.id, req.body, req.admin, ctx(req)) })),
  deletePdf: asyncHandler(async (req, res) => { const doc = await quranService.deletePdf(req.params.id, req.admin, ctx(req)); sendSuccess(res, { message: 'Quran PDF deleted', data: { _id: doc._id } }); }),
  // Admin: Surahs
  listSurahs: asyncHandler(async (req, res) => { const { items, meta } = await quranService.listSurahs(req.query); sendSuccess(res, { data: items, meta }); }),
  getSurah: asyncHandler(async (req, res) => sendSuccess(res, { data: await quranService.getSurah(req.params.id) })),
  createSurah: asyncHandler(async (req, res) => sendCreated(res, { message: 'Surah created', data: await quranService.createSurah(req.body, req.admin, ctx(req)) })),
  updateSurah: asyncHandler(async (req, res) => sendSuccess(res, { message: 'Surah updated', data: await quranService.updateSurah(req.params.id, req.body, req.admin, ctx(req)) })),
  deleteSurah: asyncHandler(async (req, res) => { const doc = await quranService.deleteSurah(req.params.id, req.admin, ctx(req)); sendSuccess(res, { message: 'Surah deleted', data: { _id: doc._id } }); }),
  // Admin: Ayahs
  listAyahs: asyncHandler(async (req, res) => { const { items, meta } = await quranService.listAyahs(req.params.id, req.query); sendSuccess(res, { data: items, meta }); }),
  getAyah: asyncHandler(async (req, res) => sendSuccess(res, { data: await quranService.getAyah(req.params.id) })),
  createAyah: asyncHandler(async (req, res) => sendCreated(res, { message: 'Ayah created', data: await quranService.createAyah(req.body, req.admin, ctx(req)) })),
  updateAyah: asyncHandler(async (req, res) => sendSuccess(res, { message: 'Ayah updated', data: await quranService.updateAyah(req.params.id, req.body, req.admin, ctx(req)) })),
  deleteAyah: asyncHandler(async (req, res) => { const doc = await quranService.deleteAyah(req.params.id, req.admin, ctx(req)); sendSuccess(res, { message: 'Ayah deleted', data: { _id: doc._id } }); }),
  // Public / mobile
  publicPdf: asyncHandler(async (req, res) => sendSuccess(res, { data: await quranService.getActivePdf() })),
  publicSurahs: asyncHandler(async (req, res) => { const { items, meta } = await quranService.listSurahs(req.query, { publicOnly: true }); sendSuccess(res, { data: items, meta }); }),
  publicSurah: asyncHandler(async (req, res) => sendSuccess(res, { data: await quranService.getSurah(req.params.id, { publicOnly: true }) })),
  publicAyahs: asyncHandler(async (req, res) => { const { items, meta } = await quranService.listAyahs(req.params.id, req.query, { publicOnly: true }); sendSuccess(res, { data: items, meta }); }),
};
