'use strict';

const CrudService = require('./crud.service');
const { centerRepository } = require('../repositories/content.repositories');
const { CENTER_STATUS_VALUES } = require('../constants/statuses');
const { MODULES } = require('../constants/audit');

const FIELDS = ['name', 'slug', 'city', 'state', 'country', 'address', 'phone', 'email', 'mapUrl', 'latitude', 'longitude', 'description', 'image', 'status'];

module.exports = new CrudService({
  repository: centerRepository,
  moduleName: MODULES.CENTERS,
  resourceName: 'Center',
  createFields: FIELDS,
  slugSource: 'name',
  labelField: 'name',
  publishable: false,
  publicFilter: { status: 'active' },
  htmlFields: ['description'],
  textFields: ['name', 'city', 'state', 'country', 'address'],
  search: { mode: 'regex', fields: ['name', 'city', 'state', 'address'] },
  filterConfig: {
    status: { type: 'enum', values: CENTER_STATUS_VALUES },
    city: { type: 'string' },
    state: { type: 'string' },
    country: { type: 'string' },
  },
  sortFields: ['createdAt', 'updatedAt', 'name', 'city', 'state'],
  defaultSort: { name: 1 },
  publicDefaultSort: { name: 1 },
});
