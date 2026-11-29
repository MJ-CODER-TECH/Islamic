'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const config = require('../config/env');
const ApiError = require('../utils/ApiError');

/** Explicit whitelist of upload kinds. Anything else is rejected. */
const UPLOAD_KINDS = Object.freeze({
  image: {
    extensions: ['jpg', 'jpeg', 'png', 'webp'],
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maxSizeMb: config.storage.maxFileSizeMb.image,
    folder: 'images',
  },
  pdf: {
    extensions: ['pdf'],
    mimeTypes: ['application/pdf'],
    maxSizeMb: config.storage.maxFileSizeMb.pdf,
    folder: 'documents',
  },
  audio: {
    extensions: ['mp3', 'm4a', 'wav'],
    mimeTypes: ['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/m4a', 'audio/wav', 'audio/x-wav', 'audio/wave', 'audio/vnd.wave'],
    maxSizeMb: config.storage.maxFileSizeMb.audio,
    folder: 'audio',
  },
  video: {
    extensions: ['mp4', 'webm'],
    mimeTypes: ['video/mp4', 'video/webm'],
    maxSizeMb: config.storage.maxFileSizeMb.video,
    folder: 'videos',
  },
});

const UPLOAD_KIND_VALUES = Object.freeze(Object.keys(UPLOAD_KINDS));

fs.mkdirSync(config.storage.tmpDir, { recursive: true });

// Files are streamed to a private temp directory under a random name; the original filename is never used.
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, config.storage.tmpDir),
  filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}.upload`),
});

const getExtension = (filename) => path.extname(String(filename || '')).slice(1).toLowerCase();

const fileFilter = (kind) => (req, file, cb) => {
  const spec = UPLOAD_KINDS[kind];
  const ext = getExtension(file.originalname);
  if (!spec.extensions.includes(ext)) {
    return cb(ApiError.unsupportedMediaType(`Unsupported file extension ".${ext || ''}". Allowed: ${spec.extensions.join(', ')}`));
  }
  if (!spec.mimeTypes.includes(String(file.mimetype).toLowerCase())) {
    return cb(ApiError.unsupportedMediaType(`Unsupported file type "${file.mimetype}"`));
  }
  return cb(null, true);
};

const buildUploader = (kind, fieldName) =>
  multer({
    storage,
    limits: {
      fileSize: UPLOAD_KINDS[kind].maxSizeMb * 1024 * 1024,
      files: 1,
      fields: 20,
      fieldSize: 64 * 1024,
    },
    fileFilter: fileFilter(kind),
  }).single(fieldName);

/**
 * Handles a single-file upload for the kind supplied in `req.params.kind`
 * (image | pdf | audio | video). Multer errors are normalised by the error middleware.
 */
const uploadSingle = (fieldName = 'file') => (req, res, next) => {
  const kind = String(req.params.kind || req.query.type || '').toLowerCase();
  if (!UPLOAD_KIND_VALUES.includes(kind)) {
    return next(ApiError.badRequest(`Invalid upload type. Allowed: ${UPLOAD_KIND_VALUES.join(', ')}`));
  }
  return buildUploader(kind, fieldName)(req, res, (err) => {
    if (err) return next(err);
    if (!req.file) return next(ApiError.badRequest(`No file uploaded. Send the file in the multipart field "${fieldName}"`));
    req.uploadKind = kind;
    return next();
  });
};

module.exports = { uploadSingle, UPLOAD_KINDS, UPLOAD_KIND_VALUES };
