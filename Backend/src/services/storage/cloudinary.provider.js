'use strict';

const config = require('../../config/env');
const ApiError = require('../../utils/ApiError');

/**
 * Cloudinary storage provider (optional). Requires the `cloudinary` package and
 * CLOUDINARY_* environment variables. Loaded lazily so the core app has no hard dependency.
 */
class CloudinaryStorageProvider {
  constructor() {
    this.name = 'cloudinary';
    this.client = null;
  }

  getClient() {
    if (this.client) return this.client;
    const { cloudName, apiKey, apiSecret } = config.storage.cloudinary;
    if (!cloudName || !apiKey || !apiSecret) {
      throw ApiError.serviceUnavailable('Cloudinary storage is not configured');
    }
    let cloudinary;
    try {
      // eslint-disable-next-line global-require, import/no-unresolved
      cloudinary = require('cloudinary').v2;
    } catch (_err) {
      throw ApiError.serviceUnavailable('Cloudinary SDK is not installed. Run "npm install cloudinary"');
    }
    cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
    this.client = cloudinary;
    return this.client;
  }

  async upload({ filePath, filename, folder }) {
    const client = this.getClient();
    const publicId = filename.replace(/\.[^.]+$/, '');
    const result = await client.uploader.upload(filePath, { folder: `sdi/${folder}`, public_id: publicId, resource_type: 'auto', overwrite: false });
    return { key: result.public_id, url: result.secure_url, provider: this.name, resourceType: result.resource_type };
  }

  async delete(key) {
    const client = this.getClient();
    await client.uploader.destroy(key, { resource_type: 'auto' });
  }

  getUrl(key) {
    return this.getClient().url(key, { secure: true });
  }
}

module.exports = CloudinaryStorageProvider;
