'use strict';

/**
 * Removes internal / sensitive fields from serialized documents.
 */
module.exports = function toJSONPlugin(schema, { hidden = [] } = {}) {
  const transform = (doc, ret) => {
    delete ret.__v;
    for (const field of hidden) delete ret[field];
    return ret;
  };
  schema.set('toJSON', { virtuals: false, transform });
  schema.set('toObject', { virtuals: false, transform });
};
