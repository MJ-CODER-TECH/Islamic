'use strict';

const ApiError = require('../utils/ApiError');
const { sanitizeRichText, stripHtml, deepStripHtml } = require('../utils/sanitize');
const auditService = require('./audit.service');
const { websiteSectionRepository } = require('../repositories/website.repository');
const { WEBSITE_SECTIONS, WEBSITE_SECTION_KEYS } = require('../constants/website');
const { AUDIT_ACTIONS, MODULES } = require('../constants/audit');

const LIMITS = { string: 500, text: 5000, html: 100000, url: 2048 };
const MAX_JSON_BYTES = 60 * 1024;

const isUrlLike = (value) => /^(https?:\/\/[^\s]+|\/[^\s]*|mailto:[^\s]+|tel:[^\s]+)$/i.test(value);

class WebsiteService {
  assertKey(key) {
    if (!WEBSITE_SECTION_KEYS.includes(key)) throw ApiError.notFound('Website section not found');
  }

  /** Validates + sanitizes a section payload against its field definitions (whitelist). */
  validatePayload(key, payload = {}) {
    const definition = WEBSITE_SECTIONS[key];
    const errors = [];
    const data = {};
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw ApiError.unprocessable('Validation failed', [{ field: 'data', message: 'data must be an object' }]);
    }
    for (const [field, type] of Object.entries(definition)) {
      if (!Object.prototype.hasOwnProperty.call(payload, field)) continue;
      const value = payload[field];
      if (value === null) { data[field] = null; continue; }
      switch (type) {
        case 'string':
        case 'text':
        case 'url':
          if (typeof value !== 'string') errors.push({ field, message: `${field} must be a string` });
          else if (value.length > LIMITS[type]) errors.push({ field, message: `${field} must be at most ${LIMITS[type]} characters` });
          else if (type === 'url' && value && !isUrlLike(value.trim())) errors.push({ field, message: `${field} must be a valid URL or path` });
          else data[field] = stripHtml(value);
          break;
        case 'html':
          if (typeof value !== 'string') errors.push({ field, message: `${field} must be a string` });
          else if (value.length > LIMITS.html) errors.push({ field, message: `${field} is too long` });
          else data[field] = sanitizeRichText(value);
          break;
        case 'boolean':
          if (typeof value !== 'boolean') errors.push({ field, message: `${field} must be a boolean` });
          else data[field] = value;
          break;
        case 'number':
          if (typeof value !== 'number' || !Number.isFinite(value)) errors.push({ field, message: `${field} must be a number` });
          else data[field] = value;
          break;
        case 'array':
          if (!Array.isArray(value)) errors.push({ field, message: `${field} must be an array` });
          else if (value.length > 100) errors.push({ field, message: `${field} may contain at most 100 items` });
          else if (JSON.stringify(value).length > MAX_JSON_BYTES) errors.push({ field, message: `${field} is too large` });
          else data[field] = deepStripHtml(value);
          break;
        case 'object':
          if (!value || typeof value !== 'object' || Array.isArray(value)) errors.push({ field, message: `${field} must be an object` });
          else if (JSON.stringify(value).length > MAX_JSON_BYTES) errors.push({ field, message: `${field} is too large` });
          else data[field] = deepStripHtml(value);
          break;
        default:
          break;
      }
    }
    if (errors.length) throw ApiError.unprocessable('Validation failed', errors);
    return data;
  }

  async getSection(key) {
    this.assertKey(key);
    const section = await websiteSectionRepository.findByKey(key, { populate: { path: 'updatedBy', select: 'name email' } });
    return section || { key, data: {}, updatedAt: null };
  }

  async getPublicSection(key) {
    this.assertKey(key);
    const section = await websiteSectionRepository.findByKey(key, { select: 'key data updatedAt' });
    return { key, data: section ? section.data : {}, updatedAt: section ? section.updatedAt : null };
  }

  async getAllPublicSections() {
    const sections = await websiteSectionRepository.find({}, { select: 'key data updatedAt' });
    const map = Object.fromEntries(WEBSITE_SECTION_KEYS.map((key) => [key, {}]));
    for (const section of sections) map[section.key] = section.data;
    return map;
  }

  /** Merges validated fields into the existing section data. */
  async updateSection(key, payload, admin, ctx) {
    this.assertKey(key);
    const validated = this.validatePayload(key, payload);
    const existing = await websiteSectionRepository.findByKey(key);
    const merged = { ...(existing ? existing.data : {}), ...validated };
    for (const [field, value] of Object.entries(merged)) if (value === null) delete merged[field];
    const section = await websiteSectionRepository.upsertByKey(key, merged, admin._id);
    await auditService.record({ admin, action: AUDIT_ACTIONS.SETTINGS_CHANGE, module: MODULES.WEBSITE, resourceId: key, description: `Website section "${key}" updated`, metadata: { fields: Object.keys(validated) }, ctx });
    return section;
  }
}

module.exports = new WebsiteService();
