'use strict';

const mongoose = require('mongoose');
const toJSONPlugin = require('./plugins/toJSON.plugin');

const { Schema } = mongoose;

const quranPdfSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 2000 },
    version: { type: String, required: true, trim: true, maxlength: 50 },
    fileUrl: { type: String, required: true, trim: true, maxlength: 2048 },
    fileSize: { type: Number, min: 0 },
    mimeType: { type: String, default: 'application/pdf', enum: ['application/pdf'] },
    checksum: { type: String, trim: true, maxlength: 128 },
    storageKey: { type: String, trim: true, maxlength: 512 },
    isActive: { type: Boolean, default: false, index: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'AdminUser' },
  },
  { timestamps: true }
);

quranPdfSchema.plugin(toJSONPlugin);
quranPdfSchema.index({ createdAt: -1 });

module.exports = mongoose.models.QuranPdf || mongoose.model('QuranPdf', quranPdfSchema);
