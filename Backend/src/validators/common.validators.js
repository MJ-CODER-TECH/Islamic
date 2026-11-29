'use strict';

const { body, param, query } = require('express-validator');

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const URL_OPTIONS = { protocols: ['http', 'https'], require_protocol: true, require_tld: false };

const optional = (chain) => chain.optional({ values: 'null' });

const str = (field, { required = false, min = 1, max = 255, lower = false } = {}) => {
  let chain = required
    ? body(field).exists({ checkFalsy: true }).withMessage(`${field} is required`)
    : optional(body(field));
  chain = chain.isString().withMessage(`${field} must be a string`).trim().isLength({ min: required ? min : 0, max }).withMessage(`${field} must be between ${min} and ${max} characters`);
  if (lower) chain = chain.toLowerCase();
  return chain;
};

const richText = (field, { required = false, max = 200000 } = {}) =>
  (required ? body(field).exists({ checkFalsy: true }).withMessage(`${field} is required`) : optional(body(field)))
    .isString().withMessage(`${field} must be a string`)
    .isLength({ max }).withMessage(`${field} is too long`);

const url = (field, { required = false } = {}) =>
  (required ? body(field).exists({ checkFalsy: true }).withMessage(`${field} is required`) : optional(body(field)))
    .isString().withMessage(`${field} must be a string`).trim()
    .custom((value) => value === '' || require('validator').isURL(value, URL_OPTIONS)).withMessage(`${field} must be a valid http(s) URL`)
    .isLength({ max: 2048 }).withMessage(`${field} is too long`);

const enumField = (field, values, { required = false } = {}) =>
  (required ? body(field).exists({ checkFalsy: true }).withMessage(`${field} is required`) : optional(body(field)))
    .isString().withMessage(`${field} must be a string`).trim().toLowerCase()
    .isIn(values).withMessage(`${field} must be one of: ${values.join(', ')}`);

const bool = (field) => optional(body(field)).isBoolean({ strict: true }).withMessage(`${field} must be a boolean`);

const int = (field, { required = false, min = 0, max = Number.MAX_SAFE_INTEGER } = {}) =>
  (required ? body(field).exists().withMessage(`${field} is required`) : optional(body(field)))
    .isInt({ min, max }).withMessage(`${field} must be an integer between ${min} and ${max}`).toInt();

const float = (field, { min, max } = {}) => optional(body(field)).isFloat({ min, max }).withMessage(`${field} must be a number`).toFloat();

const isoDate = (field, { required = false } = {}) =>
  (required ? body(field).exists({ checkFalsy: true }).withMessage(`${field} is required`) : optional(body(field)))
    .isISO8601().withMessage(`${field} must be a valid ISO 8601 date`).toDate();

const time = (field) => optional(body(field)).isString().trim().matches(TIME_REGEX).withMessage(`${field} must be in HH:mm format`);

const tags = (field = 'tags') => [
  optional(body(field)).isArray({ max: 20 }).withMessage(`${field} must be an array of at most 20 items`),
  body(`${field}.*`).isString().withMessage('tags must be strings').trim().isLength({ min: 1, max: 40 }).withMessage('each tag must be 1-40 characters').toLowerCase(),
];

const objectId = (field, { required = false } = {}) =>
  (required ? body(field).exists({ checkFalsy: true }).withMessage(`${field} is required`) : optional(body(field)))
    .isMongoId().withMessage(`${field} must be a valid id`);

const objectIdArray = (field, { max = 50 } = {}) => [
  optional(body(field)).isArray({ max }).withMessage(`${field} must be an array of at most ${max} ids`),
  body(`${field}.*`).isMongoId().withMessage(`${field} must contain valid ids`),
];

const email = (field = 'email', { required = true } = {}) =>
  (required ? body(field).exists({ checkFalsy: true }).withMessage('email is required') : optional(body(field)))
    .isString().trim().toLowerCase().isEmail().withMessage('A valid email is required').isLength({ max: 254 });

const password = (field = 'password') =>
  body(field)
    .exists({ checkFalsy: true }).withMessage(`${field} is required`)
    .isString().withMessage(`${field} must be a string`)
    .isLength({ min: 8, max: 128 }).withMessage(`${field} must be 8-128 characters`)
    .isStrongPassword({ minLength: 8, minLowercase: 1, minUppercase: 1, minNumbers: 1, minSymbols: 0 })
    .withMessage(`${field} must contain at least one uppercase letter, one lowercase letter and one number`);

const idParam = (name = 'id') => [param(name).isMongoId().withMessage(`Invalid ${name}`)];
const slugParam = (name = 'slug') => [param(name).isString().trim().toLowerCase().isLength({ min: 1, max: 140 }).matches(/^[a-z0-9-]+$/).withMessage('Invalid slug')];

const queryString = (field, { max = 100 } = {}) => query(field).optional().isString().withMessage(`${field} must be a string`).trim().isLength({ max });

const pagination = () => [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer').toInt(),
  query('limit').optional().isInt({ min: 1 }).withMessage('limit must be a positive integer').toInt(),
  queryString('sort'),
  queryString('q'),
];

/** Generic list validators: pagination + whitelisted string filters. */
const listQuery = (filters = []) => [...pagination(), ...filters.map((f) => queryString(f))];

module.exports = {
  str, richText, url, enumField, bool, int, float, isoDate, time, tags, objectId, objectIdArray, email, password,
  idParam, slugParam, queryString, pagination, listQuery, optional,
};
