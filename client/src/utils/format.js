const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

/** ₹1,00,000 style formatting (Indian grouping). */
export const formatINR = (amount) => inr.format(Math.round(Number(amount) || 0));

/** "gym" → "Gym": first letter capital, rest as typed. */
export const capitalizeFirst = (s) => {
  const t = String(s ?? '').trim();
  return t ? t[0].toLocaleUpperCase('en-IN') + t.slice(1) : t;
};

export const uid = () =>
  (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

/** Short rupee amounts for tight spaces: ₹950, ₹1.8k, ₹1.2L (lakh). */
export const formatINRShort = (amount) => {
  const n = Math.round(Number(amount) || 0);
  const abs = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(abs >= 1000000 ? 0 : 1).replace(/\.0$/, '')}L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1).replace(/\.0$/, '')}k`;
  return `${sign}₹${abs}`;
};
