const { ModelSchema, SchemaTypes, DatabaseModel } = require('@app-core/mongoose');

const modelName = 'creatorcards';

/**
 * @typedef {Object} CreatorLink
 * @property {String} title - Title of the link (1-100 chars)
 * @property {String} url - Link URL (max 200 chars; starts with http:// or https://)
 */

/**
 * @typedef {Object} ServiceRate
 * @property {String} name - Service name (3-100 chars)
 * @property {String} description - Service description (max 250 chars)
 * @property {Number} amount - Positive integer in minor units (kobo/cents/pence/pesewas)
 */

/**
 * @typedef {Object} ServiceRates
 * @property {'NGN'|'USD'|'GBP'|'GHS'} currency - Currency for all rates on the card
 * @property {ServiceRate[]} rates - Non-empty list of individual service rates
 */

/**
 * @typedef {Object} ModelSchema
 * @property {String} _id - ULID, serialized as `id` in API responses
 * @property {String} title - 3-100 chars
 * @property {String} description - max 500 chars
 * @property {String} slug - 5-50 chars; unique; letters, numbers, hyphens, underscores
 * @property {String} creator_reference - exactly 20 chars
 * @property {CreatorLink[]} links
 * @property {ServiceRates} service_rates
 * @property {'draft'|'published'} status - drafts are never publicly retrievable
 * @property {'public'|'private'} access_type - defaults to `public`
 * @property {String|null} access_code - exactly 6 alphanumeric chars; required when private
 * @property {Number} created - Unix epoch milliseconds
 * @property {Number} updated - Unix epoch milliseconds
 * @property {Number|null} deleted - null (stored as 0) unless soft-deleted
 */

const schemaConfig = {
  _id: { type: SchemaTypes.ULID },
  title: { type: SchemaTypes.String },
  description: { type: SchemaTypes.String },
  slug: { type: SchemaTypes.String, unique: true, index: true },
  creator_reference: { type: SchemaTypes.String, index: true },
  links: { type: SchemaTypes.Mixed },
  service_rates: { type: SchemaTypes.Mixed },
  status: { type: SchemaTypes.String, index: true },
  access_type: { type: SchemaTypes.String, default: 'public' },
  access_code: { type: SchemaTypes.String, default: null },
  created: { type: SchemaTypes.Number },
  updated: { type: SchemaTypes.Number },
};

const modelSchema = new ModelSchema(schemaConfig, { collection: modelName });

/** @type {ModelSchema} */
module.exports = DatabaseModel.model(modelName, modelSchema, { paranoid: true });
