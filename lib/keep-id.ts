const ID_PATTERN = /^[1-9][0-9]{0,9}$/;
// The largest value the column holds. Anything above it is a database error.
const MAX_ID = 2_147_483_647;

// Reads a bookmark ID from a path segment. Returns null when it can't be one.
export function parseKeepId(raw: string) {
  const id = Number(raw);
  return ID_PATTERN.test(raw) && id <= MAX_ID ? id : null;
}
