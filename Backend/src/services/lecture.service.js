'use strict';

const CrudService = require('./crud.service');
const { lectureRepository } = require('../repositories/content.repositories');
const { CONTENT_STATUS_VALUES } = require('../constants/statuses');
const { MODULES } = require('../constants/audit');

const FIELDS = ['title', 'slug', 'speaker', 'description', 'category', 'language', 'thumbnail', 'audioUrl', 'videoUrl', 'duration', 'tags', 'status', 'featured', 'publishedAt'];

module.exports = new CrudService({
  repository: lectureRepository,
  moduleName: MODULES.LECTURES,
  resourceName: 'Lecture',
  createFields: FIELDS,
  htmlFields: ['description'],
  textFields: ['title', 'speaker', 'category'],
  filterConfig: {
    status: { type: 'enum', values: CONTENT_STATUS_VALUES },
    category: { type: 'string', lowercase: true },
    language: { type: 'string', lowercase: true },
    speaker: { type: 'string' },
    featured: { type: 'boolean' },
    tag: { type: 'string', field: 'tags', lowercase: true },
  },
  sortFields: ['createdAt', 'updatedAt', 'publishedAt', 'title', 'speaker', 'duration'],
});
