const validator = require('@app-core/validator');
const { throwAppError } = require('@app-core/errors');
const { CreatorCardMessages } = require('@app/messages');
const CreatorCard = require('@app/repository/creator-card');
const serialize = require('./serialize');

const spec = `root {
  slug string
  access_code? any
}`;

const parsedSpec = validator.parse(spec);

async function getCard(serviceData) {
  const data = validator.validate(serviceData, parsedSpec);

  // findOne auto-excludes soft-deleted records (paranoid), so deleted cards
  // fall through to NF01 just like non-existent ones.
  const card = await CreatorCard.findOne({ query: { slug: data.slug } });

  // Access rules MUST be evaluated in this exact order.
  if (!card) {
    throwAppError(CreatorCardMessages.NF01, 'NF01');
  }
  if (card.status === 'draft') {
    throwAppError(CreatorCardMessages.NF02, 'NF02');
  }
  if (card.access_type === 'private') {
    if (!data.access_code) {
      throwAppError(CreatorCardMessages.AC03, 'AC03');
    }
    if (data.access_code !== card.access_code) {
      throwAppError(CreatorCardMessages.AC04, 'AC04');
    }
  }

  // Public retrieval NEVER exposes access_code.
  const response = serialize(card, { includeAccessCode: false });

  return response;
}

module.exports = getCard;
