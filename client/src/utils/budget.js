import { daysInMonth, toDateKey } from './date';
import { autopayCostInMonth, autopayCostOnDay } from './autopays';

/**
 * The DAILY budget is rounded DOWN to a tidy step (the monthly income is used exactly as entered);
 * what's cut off each day goes into savings.
 *   ₹0 – ₹999          → step ₹10       (₹987.40/day → ₹980)
 *   ₹1,000 – ₹9,999    → step ₹100      (₹1,833.33/day → ₹1,800)
 *   ₹10,000 – ₹99,999  → step ₹500      (₹33,333.33/day → ₹33,000)
 *   ₹1,00,000 and up   → step ₹1,000    (₹3,26,161/day → ₹3,26,000)
 */
export const roundingStep = (amount) => (amount < 1000 ? 10 : amount < 10000 ? 100 : amount < 100000 ? 500 : 1000);
export const roundBudget = (amount) => {
  const n = Math.max(0, Number(amount) || 0);
  const step = roundingStep(n);
  return Math.floor(n / step) * step;
};
/**
 * Income entries added during the month (`settings.extraIncome`: [{ date, amount }], see DataContext.settingsFor).
 * They raise the month's total budget and go straight into savings; daily budgets are not changed.
 */
export const extraIncomeTotal = (settings) => (settings?.extraIncome || []).reduce((s, e) => s + Math.max(0, Number(e.amount) || 0), 0);
/** Income entries dated up to and including `today` (saved the moment they're added). */
export const extraIncomeSaved = (settings, today) =>
  (settings?.extraIncome || []).filter((e) => e.date <= today).reduce((s, e) => s + Math.max(0, Number(e.amount) || 0), 0);
/** Monthly income as set in the budget, without income entries: what the daily budget is made from. */
const baseIncome = (settings) => Math.max(0, Number(settings?.income) || 0);

/** Month's total income: what was set (no rounding) plus income entries added during the month. */
export const budgetIncome = (settings) => Math.max(0, Number(settings?.income) || 0) + extraIncomeTotal(settings);

/**
 * `settings.autopays` is the list of autopays that count in that month (see DataContext.settingsFor);
 * each one runs in monthly cycles from its start date — see utils/autopays.js.
 */

/** Budget cost of the month's autopays (each spread over its cycle). */
export const sumAutopays = (autopays = [], monthKey) => (monthKey ? autopayCostInMonth(autopays, monthKey) : autopays.reduce((s, a) => s + Number(a.amount || 0), 0));

/** Unrounded budget for one day = Income ÷ days − what autopays cost that day (savings goal is a target only; income entries go to savings). */
export const rawDayBudget = (settings, dateKey) => {
  if (!settings || !(Number(settings.income) > 0)) return 0;
  const n = daysInMonth(dateKey.slice(0, 7));
  return Math.max(0, baseIncome(settings) / n - autopayCostOnDay(settings.autopays, dateKey));
};

/**
 * Budget for one specific day (Base / day) = the unrounded day budget rounded DOWN to its step.
 * An autopay costs amount ÷ cycle length on each day of its cycle, and nothing once it has ended,
 * so the day's budget goes back to normal when an autopay's last cycle is over.
 */
export const dayBudget = (settings, dateKey) => roundBudget(rawDayBudget(settings, dateKey));

/** Average Base / day for a month: (Income − Autopays) ÷ days, rounded down. Used for previews. */
export const baseDailyBudget = (settings, monthKey) => {
  if (!settings) return 0;
  const spendable = baseIncome(settings) - autopayCostInMonth(settings.autopays, monthKey);
  return roundBudget(Math.max(0, spendable / daysInMonth(monthKey)));
};

/** Total cut off by rounding each day of the month down — goes into savings when the month starts. */
export const roundingSaved = (settings, monthKey) => {
  if (!settings || !(Number(settings.income) > 0) || !monthKey) return 0;
  const n = daysInMonth(monthKey);
  let total = 0;
  for (let d = 1; d <= n; d += 1) {
    const key = `${monthKey}-${String(d).padStart(2, '0')}`;
    const raw = rawDayBudget(settings, key);
    total += raw - roundBudget(raw);
  }
  return total;
};

/** Budget for every day of a month: [{ day, key, budget }]. */
export const dailyBudgets = (settings, monthKey) =>
  Array.from({ length: daysInMonth(monthKey) }, (_, i) => {
    const key = `${monthKey}-${String(i + 1).padStart(2, '0')}`;
    return { day: i + 1, key, budget: dayBudget(settings, key) };
  });

/**
 * Round-up saving: every expense is counted against the budget rounded UP to the next ₹10
 * (₹247 → ₹250) and the difference (₹3) goes straight into savings.
 */
export const roundUpSpend = (amount) => Math.ceil((Number(amount) || 0) / 10) * 10;
export const roundUpSaved = (amount) => roundUpSpend(amount) - (Number(amount) || 0);
/** Expenses are stored rounded (`amount`) with what was actually paid in `paid`; the gap is saved. */
export const roundUpOf = (e) => (e.paid != null ? Number(e.amount) - Number(e.paid) : roundUpSaved(e.amount));
/** Store an expense rounded up to ₹10, keeping the real amount in `paid`. Income is left as is. */
export const withRoundUp = (e) => {
  if (e.type === 'income') { const { paid, ...rest } = e; return { ...rest, amount: Number(e.amount) }; } // eslint-disable-line no-unused-vars
  const paidAmt = Number(e.paid ?? e.amount);
  return { ...e, paid: paidAmt, amount: roundUpSpend(paidAmt) };
};

/** What a day's spending counts against its budget (each expense rounded up to ₹10). */
export const spentOn = (expenses, dateKey) =>
  expenses.filter((e) => e.type !== 'income' && e.date === dateKey).reduce((s, e) => s + roundUpSpend(e.amount), 0);

/** Round-ups saved from the month's expenses up to and including `today` (saved the moment you spend). */
export const roundUpsInMonth = (expenses, monthKey, today) =>
  expenses.filter((e) => e.type !== 'income' && e.date?.startsWith(monthKey) && e.date <= today).reduce((s, e) => s + roundUpOf(e), 0);

/**
 * Budget for a given day including carry-forward: unspent money from earlier
 * days in the month is added; overspending reduces it.
 */
export const budgetForDay = (settings, expenses, dateKey) => {
  const monthKey = dateKey.slice(0, 7);
  const day = Number(dateKey.slice(8, 10));
  let carry = 0;
  for (let d = 1; d < day; d++) {
    const key = `${monthKey}-${String(d).padStart(2, '0')}`;
    carry += dayBudget(settings, key) - spentOn(expenses, key);
  }
  return dayBudget(settings, dateKey) + carry;
};

/** green < 80% used, yellow from 80%, red over 100%. */
export const statusFor = (spent, budget) => {
  if (budget <= 0) return spent > 0 ? 'red' : 'green';
  const ratio = spent / budget;
  if (ratio > 1) return 'red';
  if (ratio >= 0.8) return 'yellow';
  return 'green';
};

export const todaySummary = (settings, expenses, date = new Date()) => {
  const key = toDateKey(date);
  const budget = budgetForDay(settings, expenses, key);
  const spent = spentOn(expenses, key);
  return { budget, spent, left: budget - spent, status: statusFor(spent, budget) };
};

/**
 * Money actually saved in a month: the budget-rounding leftover, income entries, plus for every finished day
 * (before `today`) that day's Base / day minus what was spent. The savings goal itself is a target and is NOT counted.
 */
export const savedInMonth = (settings, expenses, monthKey, today) => {
  if (!settings || !(Number(settings.income) > 0)) return 0;
  if (`${monthKey}-01` > today) return 0; // month hasn't started
  const leftovers = dailyBudgets(settings, monthKey)
    .filter((d) => d.key < today)
    .reduce((s, d) => s + d.budget - spentOn(expenses, d.key), 0);
  // budget-rounding leftover (saved when the month starts) + spending round-ups (saved instantly) + day leftovers
  // + income entries (saved the moment they're added)
  return roundingSaved(settings, monthKey) + roundUpsInMonth(expenses, monthKey, today) + leftovers + extraIncomeSaved(settings, today);
};
