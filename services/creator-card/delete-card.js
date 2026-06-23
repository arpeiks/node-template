const validator = require('@app-core/validator');
const { throwAppError } = require('@app-core/errors');
const { CreatorCardMessages } = require('@app/messages');
const CreatorCard = require('@app/repository/creator-card');
const serialize = require('./serialize');

const spec = `root {
  slug string
  creator_reference string<length:20>
}`;

const parsedSpec = validator.parse(spec);

async function deleteCard(serviceData) {
  const data = validator.validate(serviceData, parsedSpec);

  // Capture the document BEFORE deletion: deleteOne() returns an update result
  // (not the doc) and the paranoid layer mangles the unique slug on delete.
  const card = await CreatorCard.findOne({ query: { slug: data.slug } });

  if (!card) {
    throwAppError(CreatorCardMessages.NF01, 'NF01');
  }

  await CreatorCard.deleteOne({ query: { _id: card._id } });

  // Return the captured card in the creation response format, with `deleted` set.
  const response = serialize({ ...card, deleted: Date.now() }, { includeAccessCode: true });

  return response;
}

module.exports = deleteCard;
