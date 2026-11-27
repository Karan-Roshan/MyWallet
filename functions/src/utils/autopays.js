/**
 * Autopay life cycle.
 *
 * Each autopay runs in monthly cycles anchored on its start date:
 *   start 15 Nov → cycles 15 Nov–14 Dec, 15 Dec–14 Jan, …
 * Its amount is charged at the start of each cycle and spread evenly over that cycle's days
 * (so the daily budget drops by amount ÷ cycle length on every day of the cycle).
 *
 * It ends:
 *   - with no end date and not deleted → never;
 *   - with an end date → at the end of the cycle that contains the end date;
 *   - when deleted → at the end of the cycle it was deleted in (the cycle always completes).
 * After it ends, those days get the normal daily budget again.
 */

const pad = (n) => String(n).padStart(2, '0');
const parts = (key) => key.split('-').map(Number);
const toKey = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const dim = (y, m) => new Date(y, m, 0).getDate(); // m is 1-based
const utc = (key) => { const [y, m, d] = parts(key); return Date.UTC(y, m - 1, d); };
const DAY = 86400000;

export const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / DAY);
export const addDaysKey = (key, n) => { const t = new Date(utc(key) + n * DAY); return toKey(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); };

/** Same day-of-month k months later (clamped: 31 Jan + 1 month → 28/29 Feb). */
export function addMonthsKey(key, k) {
  const [y, m, d] = parts(key);
  const total = (y * 12 + (m - 1)) + k;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return toKey(ny, nm, Math.min(d, dim(ny, nm)));
}

/** Index of the cycle that contains `key` (0 = first cycle), or -1 before the start. */
function cycleIndex(start, key) {
  if (key < start) return -1;
  const [sy, sm] = parts(start);
  const [ky, km] = parts(key);
  let k = (ky * 12 + km) - (sy * 12 + sm);
  if (addMonthsKey(start, k) > key) k -= 1;
  return Math.max(0, k);
}

/** { start, end, length } of the cycle containing `key`. */
export function cycleFor(autopay, key) {
  const k = cycleIndex(autopay.startDate, key);
  if (k < 0) return null;
  const start = addMonthsKey(autopay.startDate, k);
  const next = addMonthsKey(autopay.startDate, k + 1);
  return { start, end: addDaysKey(next, -1), length: daysBetween(start, next) };
}

/** Last day the autopay counts (inclusive), or null if it never ends. */
export function activeUntil(autopay) {
  const stopKey = [autopay.deletedOn, autopay.endDate].filter(Boolean).sort()[0];
  if (!stopKey) return null;
  if (stopKey < autopay.startDate) return addDaysKey(autopay.startDate, -1); // never ran
  return cycleFor(autopay, stopKey).end;
}

export const isActiveOn = (autopay, key) => {
  if (!autopay?.startDate || key < autopay.startDate) return false;
  const until = activeUntil(autopay);
  return !until || key <= until;
};

/** Amount taken off the budget on this day. */
export const dailyCost = (autopay, key) => (isActiveOn(autopay, key) ? Number(autopay.amount || 0) / cycleFor(autopay, key).length : 0);

const monthDays = (monthKey) => {
  const [y, m] = parts(monthKey);
  return Array.from({ length: dim(y, m) }, (_, i) => `${monthKey}-${pad(i + 1)}`);
};

/** Budget cost of an autopay within a month (its spread share of the cycles that overlap the month). */
export const costInMonth = (autopay, monthKey) => monthDays(monthKey).reduce((s, k) => s + dailyCost(autopay, k), 0);

/** Counts on at least one day of the month. */
export function activeInMonth(autopay, monthKey) {
  if (!autopay?.startDate) return false;
  const first = `${monthKey}-01`;
  const last = monthDays(monthKey).at(-1);
  if (autopay.startDate > last) return false;
  const until = activeUntil(autopay);
  return !until || until >= first;
}

/** The charge (cycle start) that falls in this month, if any: its date. */
export function chargeDateInMonth(autopay, monthKey) {
  if (!activeInMonth(autopay, monthKey)) return null;
  const first = `${monthKey}-01`;
  const c = cycleFor(autopay, first);
  const candidate = c && c.start >= first ? c.start : c ? addDaysKey(c.end, 1) : autopay.startDate;
  return candidate.startsWith(monthKey) && isActiveOn(autopay, candidate) ? candidate : null;
}

/** Sum of the amounts charged in a month. */
export const chargedInMonth = (autopays = [], monthKey) =>
  autopays.reduce((s, a) => s + (chargeDateInMonth(a, monthKey) ? Number(a.amount || 0) : 0), 0);

/** Sum of the budget cost of all autopays in a month. */
export const autopayCostInMonth = (autopays = [], monthKey) => autopays.reduce((s, a) => s + costInMonth(a, monthKey), 0);

/** Sum taken off the budget on one day. */
export const autopayCostOnDay = (autopays = [], key) => autopays.reduce((s, a) => s + dailyCost(a, key), 0);
