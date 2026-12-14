// Unit identifiers: 10 lowercase hex characters from a secure random
// generator (see new-id.ts). They imply no order and never change.
export const ID_LENGTH = 10;
const ID_SOURCE = `[0-9a-f]{${ID_LENGTH}}`;

export const ID_PATTERN = new RegExp(`^${ID_SOURCE}$`);

/** A cross-reference by id in curriculum Markdown: `unit:<id>` or `unit:<id>#anchor`. */
export const UNIT_LINK = new RegExp(`^unit:(${ID_SOURCE})(#[\\w-]+)?$`);
