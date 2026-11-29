'use strict';

const CrudService = require('./crud.service');
const { mediaRepository } = require('../repositories/content.repositories');
const { CONTENT_STATUS_VALUES, MEDIA_TYPES } = require('../constants/statuses');
const { MODULES } = require('../constants/audit');

const FIELDS = ['title', 'description', 'type', 'url', 'thumbnail', 'mimeType', 'size', 'duration', 'checksum', 'storageKey', 'storageProvider', 'category', 'tags', 'status', 'featured', 'publishedAt'];

class MediaService extends CrudService {
  constructor() {
    super({
      repository: mediaRepository,
      moduleName: MODULES.MEDIA,
      resourceName: 'Media',
      createFields: FIELDS,
      hasSlug: false,
      textFields: ['title', 'description', 'category'],
      publicSelect: '-createdBy -updatedBy -uploadedBy -storageKey -storageProvider',
      filterConfig: {
        status: { type: 'enum', values: CONTENT_STATUS_VALUES },
        type: { type: 'enum', values: MEDIA_TYPES },
        category: { type: 'string', lowercase: true },
        featured: { type: 'boolean' },
        tag: { type: 'string', field: 'tags', lowercase: true },
      },
      sortFields: ['createdAt', 'updatedAt', 'publishedAt', 'title', 'size', 'duration'],
    });
  }

  async beforeCreate(data, admin) {
    data.uploadedBy = admin._id;
  }
}

module.exports = new MediaService();
