'use strict';

const ApiError = require('../utils/ApiError');
const pick = require('../utils/pick');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { buildFilter, parseSort, buildSearchFilter } = require('../utils/query');
const { generateUniqueSlug } = require('../utils/slug');
const { sanitizeRichText, stripHtml } = require('../utils/sanitize');
const auditService = require('./audit.service');
const { AUDIT_ACTIONS } = require('../constants/audit');

const PUBLIC_EXCLUDE = '-createdBy -updatedBy -uploadedBy';

/**
 * Reusable service for publishable, slug-based content collections.
 * Module services instantiate (or extend) it with an explicit field whitelist,
 * filter/sort whitelist and search strategy. All mutations are audited.
 */
class CrudService {
  constructor({
    repository,
    moduleName,
    resourceName,
    createFields,
    updateFields = createFields,
    htmlFields = [],
    textFields = [],
    hasSlug = true,
    slugSource = 'title',
    publishable = true,
    publicFilter = { status: 'published' },
    publicSelect = PUBLIC_EXCLUDE,
    adminPopulate = [{ path: 'createdBy', select: 'name email' }, { path: 'updatedBy', select: 'name email' }],
    filterConfig = {},
    publicFilterConfig,
    sortFields = ['createdAt', 'updatedAt', 'publishedAt', 'title'],
    defaultSort = { createdAt: -1 },
    publicDefaultSort = { publishedAt: -1, createdAt: -1 },
    search = { mode: 'text' },
    labelField = 'title',
  }) {
    this.repository = repository;
    this.model = repository.model;
    this.moduleName = moduleName;
    this.resourceName = resourceName;
    this.createFields = createFields;
    this.updateFields = updateFields;
    this.htmlFields = htmlFields;
    this.textFields = textFields;
    this.hasSlug = hasSlug;
    this.slugSource = slugSource;
    this.publishable = publishable;
    this.publicFilter = publicFilter;
    this.publicSelect = publicSelect;
    this.adminPopulate = adminPopulate;
    this.filterConfig = filterConfig;
    // Public clients may never filter by status (only published data is exposed)
    this.publicFilterConfig = publicFilterConfig || Object.fromEntries(Object.entries(filterConfig).filter(([key]) => key !== 'status'));
    this.sortFields = sortFields;
    this.defaultSort = defaultSort;
    this.publicDefaultSort = publicDefaultSort;
    this.search = search;
    this.labelField = labelField;
  }

  notFound() {
    return ApiError.notFound(`${this.resourceName} not found`);
  }

  sanitizeInput(data) {
    for (const field of this.htmlFields) if (typeof data[field] === 'string') data[field] = sanitizeRichText(data[field]);
    for (const field of this.textFields) if (typeof data[field] === 'string') data[field] = stripHtml(data[field]);
    return data;
  }

  /** Hook: modules can add module specific list filters (e.g. upcoming events). */
  // eslint-disable-next-line no-unused-vars
  extendListFilter(filter, query, { publicOnly }) {
    return filter;
  }

  async list(query = {}, { publicOnly = false, extraFilter } = {}) {
    const { page, limit } = parsePagination(query);
    const filter = buildFilter(query, publicOnly ? this.publicFilterConfig : this.filterConfig);
    if (publicOnly) Object.assign(filter, this.publicFilter);
    if (extraFilter) Object.assign(filter, extraFilter);
    const searchFilter = buildSearchFilter(query.q, this.search);
    if (searchFilter) Object.assign(filter, searchFilter);
    this.extendListFilter(filter, query, { publicOnly });

    const sort = parseSort(query.sort, this.sortFields, publicOnly ? this.publicDefaultSort : this.defaultSort);
    const { items, total } = await this.repository.paginate(filter, {
      page,
      limit,
      sort,
      select: publicOnly ? this.publicSelect : undefined,
      populate: publicOnly ? undefined : this.adminPopulate,
    });
    return { items, meta: buildPaginationMeta(page, limit, total) };
  }

  async getById(id, { publicOnly = false } = {}) {
    const doc = publicOnly
      ? await this.repository.findOne({ _id: id, ...this.publicFilter }, { select: this.publicSelect })
      : await this.repository.findById(id, { populate: this.adminPopulate });
    if (!doc) throw this.notFound();
    return doc;
  }

  async getBySlug(slug, { publicOnly = true } = {}) {
    const filter = { slug: String(slug).toLowerCase() };
    if (publicOnly) Object.assign(filter, this.publicFilter);
    const doc = await this.repository.findOne(filter, { select: publicOnly ? this.publicSelect : undefined });
    if (!doc) throw this.notFound();
    return doc;
  }

  // eslint-disable-next-line no-unused-vars
  async beforeCreate(data, admin) {}
  // eslint-disable-next-line no-unused-vars
  async beforeUpdate(data, doc, admin) {}
  // eslint-disable-next-line no-unused-vars
  async beforeRemove(doc, admin) {}

  async create(input, admin, ctx) {
    const data = this.sanitizeInput(pick(input, this.createFields));
    await this.beforeCreate(data, admin);
    if (this.hasSlug) data.slug = await generateUniqueSlug(this.model, data.slug || data[this.slugSource]);
    if (this.publishable && data.status === 'published' && !data.publishedAt) data.publishedAt = new Date();
    data.createdBy = admin._id;
    data.updatedBy = admin._id;
    const doc = await this.repository.create(data);
    await this.audit(admin, AUDIT_ACTIONS.CREATE, doc, ctx);
    return doc;
  }

  async update(id, input, admin, ctx) {
    const doc = await this.repository.findById(id);
    if (!doc) throw this.notFound();
    const data = this.sanitizeInput(pick(input, this.updateFields));
    await this.beforeUpdate(data, doc, admin);
    if (this.hasSlug && data.slug !== undefined && data.slug !== doc.slug) {
      data.slug = await generateUniqueSlug(this.model, data.slug || data[this.slugSource] || doc[this.slugSource], { excludeId: doc._id });
    }
    if (this.publishable && data.status === 'published' && doc.status !== 'published' && !doc.publishedAt && !data.publishedAt) {
      data.publishedAt = new Date();
    }
    Object.assign(doc, data);
    doc.updatedBy = admin._id;
    await this.repository.save(doc);
    await this.audit(admin, AUDIT_ACTIONS.UPDATE, doc, ctx, { fields: Object.keys(data) });
    return doc;
  }

  async remove(id, admin, ctx) {
    const doc = await this.repository.findById(id);
    if (!doc) throw this.notFound();
    await this.beforeRemove(doc, admin);
    await this.repository.deleteById(doc._id);
    await this.audit(admin, AUDIT_ACTIONS.DELETE, doc, ctx);
    return doc;
  }

  async setStatus(id, status, admin, ctx) {
    if (!this.publishable) throw ApiError.badRequest(`${this.resourceName} is not publishable`);
    const doc = await this.repository.findById(id);
    if (!doc) throw this.notFound();
    doc.status = status;
    if (status === 'published' && !doc.publishedAt) doc.publishedAt = new Date();
    doc.updatedBy = admin._id;
    await this.repository.save(doc);
    const action = status === 'published' ? AUDIT_ACTIONS.PUBLISH : status === 'archived' ? AUDIT_ACTIONS.ARCHIVE : AUDIT_ACTIONS.UNPUBLISH;
    await this.audit(admin, action, doc, ctx);
    return doc;
  }

  publish(id, admin, ctx) { return this.setStatus(id, 'published', admin, ctx); }
  unpublish(id, admin, ctx) { return this.setStatus(id, 'draft', admin, ctx); }
  archive(id, admin, ctx) { return this.setStatus(id, 'archived', admin, ctx); }

  audit(admin, action, doc, ctx, metadata) {
    return auditService.record({
      admin,
      action,
      module: this.moduleName,
      resourceId: doc._id,
      description: `${this.resourceName} "${doc[this.labelField] || doc._id}" ${action}`,
      metadata,
      ctx,
    });
  }
}

module.exports = CrudService;
module.exports.PUBLIC_EXCLUDE = PUBLIC_EXCLUDE;
