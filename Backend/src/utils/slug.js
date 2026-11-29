'use strict';

const crypto = require('crypto');
const { escapeRegex } = require('./query');

const slugify = (text) =>
  String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
    .replace(/-+$/g, '');

/**
 * Generates a unique slug for a model. "islamic-lecture" -> "islamic-lecture-2" when taken.
 * Uses an anchored regex on the indexed slug field so the lookup stays bounded.
 */
const generateUniqueSlug = async (Model, source, { excludeId, field = 'slug' } = {}) => {
  const base = slugify(source) || `item-${crypto.randomBytes(4).toString('hex')}`;
  const filter = { [field]: new RegExp(`^${escapeRegex(base)}(-\\d+)?$`) };
  if (excludeId) filter._id = { $ne: excludeId };
  const existing = await Model.find(filter).select(field).lean();
  const taken = new Set(existing.map((doc) => doc[field]));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
};

module.exports = { slugify, generateUniqueSlug };
