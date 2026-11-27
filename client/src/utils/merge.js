/**
 * Merge two copies of a user's data (e.g. laptop + phone) without losing anything.
 *
 *  - Lists of items with an `id` (expenses, autopays, categories, payment methods…): union by id.
 *    When both copies have the same item, `mine` (this device's latest edit) wins.
 *  - Items deleted on purpose are listed in `deletedIds` on whichever device deleted them,
 *    so a merge never brings them back.
 *  - Objects (profile, months, overrides…): combined key by key, `mine` wins on the same key.
 *  - A "Reset app" (`resetAt`) newer than the other copy wins completely.
 */
const isIdList = (v) => Array.isArray(v) && v.every((x) => x && typeof x === 'object' && 'id' in x);
const isPlainObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

function mergeValue(theirs, mine, deleted) {
  if (mine === undefined) return theirs;
  if (theirs === undefined) return mine;
  if (isIdList(theirs) && isIdList(mine)) {
    const byId = new Map();
    theirs.forEach((x) => byId.set(x.id, x));
    mine.forEach((x) => byId.set(x.id, x));
    return [...byId.values()].filter((x) => !deleted.has(x.id));
  }
  if (Array.isArray(theirs) && Array.isArray(mine)) return [...new Set([...theirs, ...mine])];
  if (isPlainObject(theirs) && isPlainObject(mine)) {
    const out = { ...theirs };
    Object.keys(mine).forEach((k) => { out[k] = mergeValue(theirs[k], mine[k], deleted); });
    return out;
  }
  return mine;
}

export function mergeUserData(theirs, mine) {
  if (!theirs) return mine;
  if (!mine) return theirs;
  if ((mine.resetAt || 0) > (theirs.resetAt || 0)) return mine;
  if ((theirs.resetAt || 0) > (mine.resetAt || 0)) return theirs;
  const deleted = new Set([...(theirs.deletedIds || []), ...(mine.deletedIds || [])]);
  const merged = mergeValue(theirs, mine, deleted);
  merged.deletedIds = [...deleted];
  return merged;
}
