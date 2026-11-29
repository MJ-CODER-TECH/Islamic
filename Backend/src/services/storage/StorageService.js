'use strict';

const config = require('../../config/env');

const LocalStorageProvider = require('./local.provider');
const CloudinaryStorageProvider = require('./cloudinary.provider');
const R2StorageProvider = require('./r2.provider');

/**
 * Storage abstraction.
 *
 * The rest of the application only depends on this interface:
 *
 * upload({
 *   filePath | buffer,
 *   filename,
 *   folder,
 *   mimeType,
 *   size
 * })
 *
 * -> {
 *   key,
 *   url,
 *   provider
 * }
 *
 * delete(key)
 *
 * getUrl(key)
 */
class StorageService {
  constructor(provider) {
    this.provider = provider;
  }

  // ========================================================
  // Provider factory
  // ========================================================

  static createProvider(name) {
    switch (
      String(name || '').toLowerCase()
    ) {
      case 'cloudinary':
        return new CloudinaryStorageProvider();

      case 'r2':
        return new R2StorageProvider();

      case 'local':
      default:
        return new LocalStorageProvider();
    }
  }

  // ========================================================
  // Provider name
  // ========================================================

  get providerName() {
    return this.provider.name;
  }

  // ========================================================
  // Upload
  // ========================================================

  upload(params) {
    return this.provider.upload(params);
  }

  // ========================================================
  // Delete
  // ========================================================

  delete(key) {
    return this.provider.delete(key);
  }

  // ========================================================
  // URL
  // ========================================================

  getUrl(key) {
    return this.provider.getUrl(key);
  }
}

// ==========================================================
// Active storage provider
// ==========================================================

module.exports =
  new StorageService(
    StorageService.createProvider(
      config.storage.provider
    )
  );

// Export class for tests/custom provider usage.
module.exports.StorageService =
  StorageService;
