'use strict';

const CrudService = require('./crud.service');
const { newsRepository } = require('../repositories/content.repositories');
const { CONTENT_STATUS_VALUES } = require('../constants/statuses');
const { MODULES } = require('../constants/audit');

const FIELDS = ['title', 'slug', 'excerpt', 'content', 'featuredImage', 'category', 'author', 'tags', 'status', 'featured', 'publishedAt'];

module.exports = new CrudService({
  repository: newsRepository,
  moduleName: MODULES.NEWS,
  resourceName: 'News article',
  createFields: FIELDS,
  htmlFields: ['content'],
  textFields: ['title', 'excerpt', 'author', 'category'],
  filterConfig: {
    status: { type: 'enum', values: CONTENT_STATUS_VALUES },
    category: { type: 'string', lowercase: true },
    featured: { type: 'boolean' },
    author: { type: 'string' },
    tag: { type: 'string', field: 'tags', lowercase: true },
  },
});
