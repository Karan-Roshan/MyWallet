const pad = (n) => String(n).padStart(2, '0');

/** Local date as YYYY-MM-DD (avoids UTC shifts from toISOString). */
export const toDateKey = (d = new Date()) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Month key as YYYY-MM. */
export const toMonthKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

export const todayKey = () => toDateKey(new Date());

export const addDays = (dateKey, days) => {
  const [y, m, d] = dateKey.split('-').map(Number);
  return toDateKey(new Date(y, m - 1, d + days));
};

export const daysInMonth = (monthKey) => {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
};

export const shiftMonth = (monthKey, delta) => {
  const [y, m] = monthKey.split('-').map(Number);
  return toMonthKey(new Date(y, m - 1 + delta, 1));
};

export const monthLabel = (monthKey) => {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
};

export const dayLabel = (dateKey) => {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
};

/** Current local time as "HH:MM" (24-hour). */
export const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

/** When an expense happened that day: its `time`, else the time it was entered (older records), else midnight. */
export const timeOfExpense = (e) => {
  if (e?.time) return e.time;
  if (e?.createdAt > 1e12) { const d = new Date(e.createdAt); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }
  return '00:00';
};

/** Latest first within a day (by the time it happened; entry order breaks ties). */
export const byTimeDesc = (a, b) => timeOfExpense(b).localeCompare(timeOfExpense(a)) || (b.createdAt || 0) - (a.createdAt || 0);
