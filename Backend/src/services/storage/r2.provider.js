'use strict';

const fs = require('fs');
const path = require('path');

const {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} = require('@aws-sdk/client-s3');

const config = require('../../config/env');
const ApiError = require('../../utils/ApiError');

class R2StorageProvider {
  constructor() {
    this.name = 'r2';
    this.client = null;
  }

  // ========================================================
  // R2 Client
  // ========================================================

  getClient() {
    if (this.client) {
      return this.client;
    }

    const {
      accountId,
      accessKeyId,
      secretAccessKey,
      bucket,
    } = config.storage.r2;

    if (
      !accountId ||
      !accessKeyId ||
      !secretAccessKey ||
      !bucket
    ) {
      throw ApiError.serviceUnavailable(
        'Cloudflare R2 storage is not configured'
      );
    }

    this.client = new S3Client({
      region: 'auto',

      endpoint:
        `https://${accountId}.r2.cloudflarestorage.com`,

      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });

    return this.client;
  }

  // ========================================================
  // Build object key
  // ========================================================

  buildKey(folder, filename) {
    const cleanFolder = String(
      folder || 'uploads'
    )
      .replace(/\\/g, '/')
      .replace(/^\/+|\/+$/g, '');

    const cleanFilename = path
      .basename(
        String(filename || 'file')
      )
      .replace(
        /[^a-zA-Z0-9._-]/g,
        '_'
      );

    return cleanFolder
      ? `${cleanFolder}/${cleanFilename}`
      : cleanFilename;
  }

  // ========================================================
  // Upload
  // ========================================================

  async upload({
    filePath,
    buffer,
    filename,
    folder,
    mimeType,
    size,
  }) {
    const client = this.getClient();

    const bucket =
      config.storage.r2.bucket;

    const key = this.buildKey(
      folder,
      filename
    );

    let body = buffer;

    if (!body && filePath) {
      body =
        await fs.promises.readFile(
          filePath
        );
    }

    if (!body) {
      throw ApiError.badRequest(
        'No file data provided for upload'
      );
    }

    try {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,

          Key: key,

          Body: body,

          ContentType:
            mimeType ||
            'application/octet-stream',

          ContentLength:
            Number.isFinite(size)
              ? size
              : undefined,
        })
      );
    } catch (error) {
      throw ApiError.serviceUnavailable(
        'Cloudflare R2 upload failed'
      );
    }

    return {
      key,

      url: this.getUrl(key),

      provider: this.name,
    };
  }

  // ========================================================
  // Delete
  // ========================================================

  async delete(key) {
    if (!key) {
      return;
    }

    const client =
      this.getClient();

    try {
      await client.send(
        new DeleteObjectCommand({
          Bucket:
            config.storage.r2.bucket,

          Key: key,
        })
      );
    } catch (error) {
      throw ApiError.serviceUnavailable(
        'Cloudflare R2 delete failed'
      );
    }
  }

  // ========================================================
  // Public URL
  // ========================================================

  getUrl(key) {
    const publicUrl =
      config.storage.r2.publicUrl;

    if (!publicUrl) {
      throw ApiError.serviceUnavailable(
        'Cloudflare R2 public URL is not configured'
      );
    }

    const cleanKey = String(key)
      .replace(/^\/+/, '');

    return `${publicUrl}/${cleanKey}`;
  }
}

module.exports =
  R2StorageProvider;
