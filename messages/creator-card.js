module.exports = {
  // Success
  CREATED: 'Creator Card Created Successfully.',
  RETRIEVED: 'Creator Card Retrieved Successfully.',
  DELETED: 'Creator Card Deleted Successfully.',

  // Business rule errors (custom codes)
  SL02: 'Slug is already taken',
  AC01: 'access_code is required when access_type is private',
  AC05: 'access_code can only be set on private cards',
  NF01: 'Creator card not found',
  NF02: 'Creator card not found',
  AC03: 'This card is private. An access code is required',
  AC04: 'Invalid access code',

  // Additional field-level checks the VSL validator cannot express (all return 400)
  INVALID_SLUG: 'slug may only contain letters, numbers, hyphens and underscores',
  INVALID_URL: 'each link url must start with http:// or https://',
  EMPTY_RATES: 'service_rates.rates must be a non-empty array',
  INVALID_AMOUNT: 'each rate amount must be a positive integer (minor units)',
  INVALID_ACCESS_CODE: 'access_code must be exactly 6 alphanumeric characters',
};
