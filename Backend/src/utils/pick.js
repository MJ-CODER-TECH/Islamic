'use strict';

/** Returns a new object containing only the whitelisted keys (undefined values dropped). */
const pick = (source, keys = []) => {
  const result = {};
  if (!source || typeof source !== 'object') return result;
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) {
      result[key] = source[key];
    }
  }
  return result;
};

module.exports = pick;
