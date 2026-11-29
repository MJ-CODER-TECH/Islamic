'use strict';

const CrudService = require('./crud.service');
const { contentRepository } = require('../repositories/content.repositories');
const { CONTENT_STATUS_VALUES } = require('../constants/statuses');
const { MODULES } = require('../constants/audit');

const FIELDS = ['title', 'arabicTitle', 'slug', 'shortDescription', 'content', 'arabicContent', 'englishContent', 'category', 'author', 'coverImage', 'tags', 'status', 'featured', 'publishedAt'];

module.exports = new CrudService({
  repository: contentRepository,
  moduleName: MODULES.CONTENT,
  resourceName: 'Content',
  createFields: FIELDS,
  htmlFields: ['content', 'arabicContent', 'englishContent'],
  textFields: ['title', 'arabicTitle', 'shortDescription', 'author', 'category'],
  filterConfig: {
    status: { type: 'enum', values: CONTENT_STATUS_VALUES },
    category: { type: 'string', lowercase: true },
    featured: { type: 'boolean' },
    author: { type: 'string' },
    tag: { type: 'string', field: 'tags', lowercase: true },
  },
});
