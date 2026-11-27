import { autopayCostOnDay } from './autopays.js';
// Server-side copy of the daily budget logic (mirrors client/src/utils/budget.js).
const pad = (n) => String(n).padStart(2, '0');
export const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

// Budgets are per month: a month without saved settings has no budget (₹0).
function settingsFor(data, mKey) {
  return data.months?.[mKey] || null;
}

// Each expense counts rounded UP to the next ₹10 (the round-up goes to savings).
const spentOn = (expenses, key) =>
  expenses.filter((e) => e.type !== 'income' && e.date === key).reduce((s, e) => s + Math.ceil((Number(e.amount) || 0) / 10) * 10, 0);

/** Budget for one day: income ÷ days − what autopays cost that day (each spread over its monthly cycle). */
function dayBudget(s, autopays, mKey, n, d) {
  if (!s || !(Number(s.income) > 0)) return 0;
  // Income used as entered; the DAY budget is rounded down to a tidy step (cut-off goes to savings).
  const raw = Math.max(0, (Number(s.income) || 0) / n - autopayCostOnDay(autopays, `${mKey}-${pad(d)}`));
  const step = raw < 1000 ? 10 : raw < 10000 ? 100 : raw < 100000 ? 500 : 1000;
  return Math.floor(raw / step) * step;
}

/** Today's budget = that day's base budget (no carry-forward); spending today comes straight off it. */
export function todaySummary(data, date) {
  const mKey = monthKey(date);
  const s = settingsFor(data, mKey);
  const n = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const budget = dayBudget(s, data.autopays || [], mKey, n, date.getDate());
  const spent = spentOn(data.expenses || [], dateKey(date));
  return { budget, spent, left: budget - spent };
}
