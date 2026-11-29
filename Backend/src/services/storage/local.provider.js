'use strict';

const fs = require('fs');
const path = require('path');
const config = require('../../config/env');
const ApiError = require('../../utils/ApiError');

/**
 * Stores files on the local disk under UPLOAD_DIR/<folder>/<random-name>.
 * Suitable for single-server deployments; swap for Cloudinary/S3 in production clusters.
 */
class LocalStorageProvider {
  constructor() {
    this.name = 'local';
    this.baseDir = config.storage.uploadDir;
    this.publicPath = '/uploads';
  }

  resolveSafe(key) {
    const target = path.resolve(this.baseDir, key);
    if (!target.startsWith(this.baseDir + path.sep)) throw ApiError.badRequest('Invalid storage key');
    return target;
  }

  async upload({ filePath, buffer, filename, folder }) {
    const key = `${folder}/${filename}`;
    const destination = this.resolveSafe(key);
    await fs.promises.mkdir(path.dirname(destination), { recursive: true });
    if (buffer) {
      await fs.promises.writeFile(destination, buffer);
    } else {
      try {
        await fs.promises.rename(filePath, destination);
      } catch (err) {
        if (err.code !== 'EXDEV') throw err;
        await fs.promises.copyFile(filePath, destination);
        await fs.promises.unlink(filePath);
      }
    }
    return { key, url: this.getUrl(key), provider: this.name };
  }

  async delete(key) {
    const target = this.resolveSafe(key);
    await fs.promises.unlink(target).catch((err) => {
      if (err.code !== 'ENOENT') throw err;
    });
  }

  getUrl(key) {
    return `${config.urls.publicBase}${this.publicPath}/${key}`;
  }
}

module.exports = LocalStorageProvider;
