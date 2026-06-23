const validator = require('@app-core/validator');
const { throwAppError } = require('@app-core/errors');
const { randomBytes } = require('@app-core/randomness');
const { CreatorCardMessages } = require('@app/messages');
const CreatorCard = require('@app/repository/creator-card');
const serialize = require('./serialize');

// VSL handles all field-level validation (types, required, lengths, enums).
// Any failure here is thrown by the validator with HTTP 400.
const spec = `root {
  title string<minLength:3|maxLength:100>
  description? string<maxLength:500>
  slug? string<lengthBetween:5,50>
  creator_reference string<length:20>
  links[]? {
    title string<minLength:1|maxLength:100>
    url string<maxLength:200>
  }
  service_rates? {
    currency string(NGN|USD|GBP|GHS)
    rates[] {
      name string<minLength:3|maxLength:100>
      description string<maxLength:250>
      amount number<min:1>
    }
  }
  status string(draft|published)
  access_type? string(public|private)
  access_code? string<length:6>
}`;

const parsedSpec = validator.parse(spec);

// Per the README "No Regex Allowed" rule, all string checks below use only basic
// string methods and character comparisons — no RegExp, .test(), .match(), or
// pattern-based .replace().
function isAlphaNumeric(ch) {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || (ch >= '0' && ch <= '9');
}

function isSlugChar(ch) {
  return isAlphaNumeric(ch) || ch === '-' || ch === '_';
}

function isWhitespace(ch) {
  return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f' || ch === '\v';
}

function isValidSlug(slug) {
  return slug.length > 0 && slug.split('').every(isSlugChar);
}

function isValidUrl(url) {
  return url.startsWith('http://') || url.startsWith('https://');
}

function isSixAlphaNumeric(code) {
  return code.length === 6 && code.split('').every(isAlphaNumeric);
}

// 1) lowercase, 2) collapse each whitespace run to a single hyphen,
// 3) drop any char that is not a letter, number, hyphen, or underscore.
function slugify(title) {
  const built = title
    .toLowerCase()
    .split('')
    .reduce(
      (acc, ch) => {
        if (isWhitespace(ch)) {
          // Step 2: whitespace becomes a hyphen (runs collapse to one).
          acc.pending = true;
        } else if (isSlugChar(ch)) {
          acc.str += acc.pending && acc.str.length ? `-${ch}` : ch;
          acc.pending = false;
        }
        // Step 3: any other char is dropped, WITHOUT clearing a pending hyphen.
        return acc;
      },
      { str: '', pending: false }
    );

  return built.str.slice(0, 50);
}

async function slugExists(slug) {
  const existing = await CreatorCard.findOne({ query: { slug }, projections: { _id: 1 } });
  return Boolean(existing);
}

async function resolveSlug(providedSlug, title) {
  let slug;

  if (providedSlug) {
    if (await slugExists(providedSlug)) {
      throwAppError(CreatorCardMessages.SL02, 'SL02');
    }
    slug = providedSlug;
  } else {
    const base = slugify(title);

    if (base.length >= 5 && !(await slugExists(base))) {
      slug = base;
    } else {
      const stem = base.slice(0, 43);
      let candidate = `${stem}-${randomBytes(6)}`;
      // Guarantee uniqueness even on the (very unlikely) suffix collision.
      // eslint-disable-next-line no-await-in-loop
      while (await slugExists(candidate)) {
        candidate = `${stem}-${randomBytes(6)}`;
      }
      slug = candidate;
    }
  }

  return slug;
}

async function createCard(serviceData, options = {}) {
  const data = validator.validate(serviceData, parsedSpec);

  // --- Additional field-level checks VSL cannot express (all return HTTP 400) ---
  if (data.slug && !isValidSlug(data.slug)) {
    throwAppError(CreatorCardMessages.INVALID_SLUG, 'VLD_SLUG');
  }

  (data.links || []).forEach((link) => {
    if (!isValidUrl(link.url)) {
      throwAppError(CreatorCardMessages.INVALID_URL, 'VLD_URL');
    }
  });

  if (data.service_rates) {
    const { rates } = data.service_rates;
    if (!Array.isArray(rates) || rates.length === 0) {
      throwAppError(CreatorCardMessages.EMPTY_RATES, 'VLD_RATES');
    }
    rates.forEach((rate) => {
      if (!Number.isInteger(rate.amount) || rate.amount < 1) {
        throwAppError(CreatorCardMessages.INVALID_AMOUNT, 'VLD_AMOUNT');
      }
    });
  }

  // --- Business rule: conditional access_code ---
  const accessType = data.access_type || 'public';

  if (accessType === 'private' && !data.access_code) {
    throwAppError(CreatorCardMessages.AC01, 'AC01');
  }
  if (accessType !== 'private' && data.access_code) {
    throwAppError(CreatorCardMessages.AC05, 'AC05');
  }
  if (data.access_code && !isSixAlphaNumeric(data.access_code)) {
    throwAppError(CreatorCardMessages.INVALID_ACCESS_CODE, 'VLD_CODE');
  }

  // --- Business rule: slug uniqueness / auto-generation ---
  const slug = await resolveSlug(data.slug, data.title);

  const created = await CreatorCard.create(
    {
      title: data.title,
      description: data.description,
      slug,
      creator_reference: data.creator_reference,
      links: data.links || [],
      service_rates: data.service_rates,
      status: data.status,
      access_type: accessType,
      access_code: data.access_code || null,
    },
    options.session ? { session: options.session } : {}
  );

  const response = serialize(created, { includeAccessCode: true });

  return response;
}

module.exports = createCard;
