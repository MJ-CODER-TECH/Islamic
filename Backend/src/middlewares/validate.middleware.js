'use strict';

const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Runs express-validator chains and converts failures into a 422 ApiError.
 */
const validate = (validations = []) => async (req, res, next) => {
  try {
    for (const validation of validations) {
      // eslint-disable-next-line no-await-in-loop
      await validation.run(req);
    }
    const result = validationResult(req);
    if (result.isEmpty()) return next();
    const errors = result.array({ onlyFirstError: true }).map((e) => ({
      field: e.type === 'field' ? e.path : e.type,
      location: e.location,
      message: e.msg,
    }));
    return next(ApiError.unprocessable('Validation failed', errors));
  } catch (err) {
    return next(err);
  }
};

module.exports = validate;
