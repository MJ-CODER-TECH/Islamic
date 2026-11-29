'use strict';

const mongoose = require('mongoose');

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isValidObjectId = (value) => typeof value === 'string' && /^[a-fA-F0-9]{24}$/.test(value) && mongoose.isValidObjectId(value);

/**
 * Builds a sort object from `?sort=-createdAt,title` restricted to whitelisted fields.
 */
const parseSort = (sortParam, allowedFields = [], defaultSort = { createdAt: -1 }) => {
  if (!sortParam || typeof sortParam !== 'string') return defaultSort;
  const sort = {};
  sortParam
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3)
    .forEach((part) => {
      const desc = part.startsWith('-');
      const field = desc ? part.slice(1) : part;
      if (allowedFields.includes(field)) sort[field] = desc ? -1 : 1;
    });
  return Object.keys(sort).length ? sort : defaultSort;
};

/**
 * Builds a Mongo filter from query params using an explicit whitelist config:
 * { status: { type: 'enum', values: [...] }, category: { type: 'string' }, featured: { type: 'boolean' } }
 * Only primitive string values are accepted; arrays/objects from the client are ignored.
 */
const buildFilter = (query = {}, filterConfig = {}) => {
  const filter = {};
  for (const [key, cfg] of Object.entries(filterConfig)) {
    const raw = query[key];
    if (raw === undefined || raw === null || raw === '') continue;
    if (typeof raw !== 'string' && typeof raw !== 'number' && typeof raw !== 'boolean') continue;
    const value = String(raw).trim().slice(0, 200);
    const field = cfg.field || key;
    switch (cfg.type) {
      case 'enum':
        if (cfg.values.includes(value)) filter[field] = value;
        break;
      case 'boolean':
        if (value === 'true') filter[field] = true;
        else if (value === 'false') filter[field] = false;
        break;
      case 'string':
        filter[field] = cfg.lowercase ? value.toLowerCase() : value;
        break;
      case 'objectId':
        if (isValidObjectId(value)) filter[field] = value;
        break;
      case 'number': {
        const n = Number(value);
        if (Number.isFinite(n)) filter[field] = n;
        break;
      }
      case 'dateFrom': {
        const d = new Date(value);
        if (!Number.isNaN(d.getTime())) filter[field] = { ...(filter[field] || {}), $gte: d };
        break;
      }
      case 'dateTo': {
        const d = new Date(value);
        if (!Number.isNaN(d.getTime())) filter[field] = { ...(filter[field] || {}), $lte: d };
        break;
      }
      default:
        break;
    }
  }
  return filter;
};

/**
 * Builds a bounded search filter.
 * mode "text"  -> uses the collection's MongoDB text index ($text).
 * mode "regex" -> escaped, length-limited, case-insensitive regex across a few fields
 *                 (only for small collections such as Surahs, Centers, Admin users).
 */
const buildSearchFilter = (q, { mode = 'text', fields = [] } = {}) => {
  if (!q || typeof q !== 'string') return null;
  const term = q.trim().slice(0, 100);
  if (!term) return null;
  if (mode === 'text') return { $text: { $search: term } };
  const rx = new RegExp(escapeRegex(term), 'i');
  return { $or: fields.map((field) => ({ [field]: rx })) };
};

module.exports = { escapeRegex, isValidObjectId, parseSort, buildFilter, buildSearchFilter };
