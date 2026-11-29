'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const storageService = require('./storage/StorageService');
const auditService = require('./audit.service');
const ApiError = require('../utils/ApiError');
const { detectFileType } = require('../utils/fileType');
const { UPLOAD_KINDS } = require('../middlewares/upload.middleware');
const { AUDIT_ACTIONS, MODULES } = require('../constants/audit');

const readHeader = async (filePath, bytes = 32) => {
  const handle = await fs.promises.open(filePath, 'r');
  try {
    const buffer = Buffer.alloc(bytes);
    const { bytesRead } = await handle.read(buffer, 0, bytes, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
};

const sha256File = (filePath) =>
  new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    fs.createReadStream(filePath).on('data', (chunk) => hash.update(chunk)).on('end', () => resolve(hash.digest('hex'))).on('error', reject);
  });

const sanitizeFilename = (name) => path.basename(String(name || 'file')).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);

class UploadService {
  /**
   * Validates the real file content (magic numbers), computes a checksum and
   * hands the file to the configured storage provider under a random name.
   */
  async process(file, kind, admin, ctx) {
    const spec = UPLOAD_KINDS[kind];
    if (!spec) throw ApiError.badRequest('Invalid upload type');
    try {
      const header = await readHeader(file.path);
      const detected = detectFileType(header);
      const allowedExt = detected ? detected.extensions.filter((ext) => spec.extensions.includes(ext)) : [];
      if (!detected || !allowedExt.length) {
        throw ApiError.unsupportedMediaType('File content does not match an allowed file type');
      }
      const originalExt = path.extname(file.originalname || '').slice(1).toLowerCase();
      const extension = allowedExt.includes(originalExt) ? originalExt : allowedExt[0];
      const checksum = await sha256File(file.path);
      const filename = `${Date.now().toString(36)}-${crypto.randomUUID()}.${extension}`;

      const stored = await storageService.upload({ filePath: file.path, filename, folder: spec.folder, mimeType: detected.mime, size: file.size });

      const result = {
        url: stored.url,
        key: stored.key,
        provider: stored.provider,
        kind,
        mimeType: detected.mime,
        extension,
        size: file.size,
        checksum,
        originalName: sanitizeFilename(file.originalname),
      };
      await auditService.record({
        admin,
        action: AUDIT_ACTIONS.UPLOAD,
        module: MODULES.UPLOADS,
        resourceId: stored.key,
        description: `Uploaded ${kind} file`,
        metadata: { kind, size: file.size, mimeType: detected.mime, checksum },
        ctx,
      });
      return result;
    } finally {
      await fs.promises.unlink(file.path).catch(() => {});
    }
  }
}

module.exports = new UploadService();
