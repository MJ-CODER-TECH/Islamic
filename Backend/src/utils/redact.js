'use strict';

const SENSITIVE_KEY_FRAGMENTS = [
  'password',
  'passwd',
  'token',
  'authorization',
  'cookie',
  'secret',
  'otp',
  'apikey',
  'privatekey',
  'jwt',
  'credential',
];

const REDACTED = '[REDACTED]';
const MAX_DEPTH = 8;

const isSensitiveKey = (key) => {
  const normalized = String(key).toLowerCase().replace(/[-_\s]/g, '');
  return SENSITIVE_KEY_FRAGMENTS.some((fragment) => normalized.includes(fragment));
};

/** Redacts sensitive values in plain strings (query params, bearer headers). */
const redactString = (value) => {
  if (typeof value !== 'string') return value;
  return value
    .replace(/(token|password|secret|otp|key)=([^&\s]+)/gi, '$1=[REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9\-_.~+/]+=*/g, 'Bearer [REDACTED]');
};

/** Mutates an object in place, replacing sensitive values. Symbol keys are preserved. */
const redactInPlace = (value, depth = 0, seen = new WeakSet()) => {
  if (!value || typeof value !== 'object' || depth > MAX_DEPTH || seen.has(value)) return value;
  seen.add(value);
  if (Array.isArray(value)) {
    value.forEach((item, i) => {
      if (item && typeof item === 'object') redactInPlace(item, depth + 1, seen);
      else if (typeof item === 'string') value[i] = redactString(item);
    });
    return value;
  }
  for (const key of Object.keys(value)) {
    const current = value[key];
    if (isSensitiveKey(key)) {
      value[key] = REDACTED;
    } else if (current && typeof current === 'object') {
      redactInPlace(current, depth + 1, seen);
    } else if (typeof current === 'string') {
      value[key] = redactString(current);
    }
  }
  return value;
};

/** Returns a deep-cloned, redacted copy suitable for persistence (audit metadata). */
const redactObject = (value) => {
  if (value === undefined || value === null) return value;
  let clone;
  try {
    clone = JSON.parse(JSON.stringify(value));
  } catch (_err) {
    return REDACTED;
  }
  return redactInPlace(clone);
};

module.exports = { redactInPlace, redactObject, redactString, isSensitiveKey, REDACTED };
