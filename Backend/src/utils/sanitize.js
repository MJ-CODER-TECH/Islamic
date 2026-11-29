'use strict';

const sanitizeHtmlLib = require('sanitize-html');

const RICH_TEXT_OPTIONS = {
  allowedTags: [
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr', 'blockquote', 'pre', 'code',
    'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'u', 's', 'sub', 'sup', 'span', 'div',
    'a', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'figure', 'figcaption',
  ],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
    img: ['src', 'alt', 'title', 'width', 'height'],
    '*': ['dir', 'lang', 'class'],
    td: ['colspan', 'rowspan'],
    th: ['colspan', 'rowspan'],
  },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesByTag: { img: ['http', 'https'] },
  transformTags: {
    a: sanitizeHtmlLib.simpleTransform('a', { rel: 'noopener noreferrer' }, true),
  },
  disallowedTagsMode: 'discard',
};

/** Sanitizes rich text (HTML) supplied by administrators. */
const sanitizeRichText = (value) => (typeof value === 'string' ? sanitizeHtmlLib(value, RICH_TEXT_OPTIONS) : value);

/** Strips all HTML tags from plain-text fields (titles, names...). */
const stripHtml = (value) => (typeof value === 'string' ? value.replace(/<[^>]*>/g, '').trim() : value);

/** Recursively strips HTML from every string inside arrays/objects (bounded depth). */
const deepStripHtml = (value, depth = 0) => {
  if (depth > 6) return undefined;
  if (typeof value === 'string') return stripHtml(value);
  if (Array.isArray(value)) return value.slice(0, 200).map((item) => deepStripHtml(item, depth + 1));
  if (value instanceof Date || Buffer.isBuffer(value)) return value;
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null) return value;
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith('$') || k.includes('.')) continue;
      out[k] = deepStripHtml(v, depth + 1);
    }
    return out;
  }
  return value;
};

module.exports = { sanitizeRichText, stripHtml, deepStripHtml };
