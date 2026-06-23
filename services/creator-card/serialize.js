/**
 * Maps a stored Creator Card document to its API representation.
 * - `_id` is always exposed as `id` (never `_id`).
 * - `deleted` is `null` while the card is active (stored as 0 by the paranoid layer).
 * - `access_code` is included only when explicitly requested (creation / deletion
 *   responses) and is NEVER exposed by the public retrieval endpoint.
 *
 * @param {Object} doc - The raw (lean) Mongoose document.
 * @param {{includeAccessCode?: boolean}} [options]
 * @returns {Object|undefined}
 */
function serialize(doc, options = {}) {
  if (!doc) return undefined;

  const { includeAccessCode = false } = options;

  const data = {
    id: doc._id,
    title: doc.title,
    description: doc.description,
    slug: doc.slug,
    creator_reference: doc.creator_reference,
    links: doc.links || [],
    service_rates: doc.service_rates,
    status: doc.status,
    access_type: doc.access_type,
  };

  if (includeAccessCode) {
    data.access_code = doc.access_code ?? null;
  }

  data.created = doc.created ?? null;
  data.updated = doc.updated ?? null;
  data.deleted = doc.deleted ? doc.deleted : null;

  return data;
}

module.exports = serialize;
