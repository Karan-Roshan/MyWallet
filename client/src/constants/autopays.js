/** Legacy autopay categories (from before autopays used the expense categories): icon + colour. */
export const AUTOPAY_STYLE = {
  Rent: { fa: 'house', color: '#f97316' },
  EMI: { fa: 'building-columns', color: '#0ea5e9' },
  Subscriptions: { fa: 'tv', color: '#8b5cf6' },
  SIP: { fa: 'chart-line', color: '#16a34a' },
  Insurance: { fa: 'shield-halved', color: '#14b8a6' },
  Bills: { fa: 'bolt', color: '#eab308' },
  Other: { fa: 'ellipsis', color: '#64748b' },
};

/** One-tap presets on the add form (categories match the Categories page). */
export const AUTOPAY_PRESETS = [
  { name: 'Rent', category: 'Bills', fa: 'house', color: '#f97316' },
  { name: 'EMI', category: 'Bills', fa: 'building-columns', color: '#0ea5e9' },
  { name: 'Netflix', category: 'Subscriptions', fa: 'tv', color: '#8b5cf6' },
  { name: 'SIP', category: 'Other', fa: 'chart-line', color: '#22c55e' },
  { name: 'Electricity', category: 'Bills', fa: 'bolt', color: '#eab308' },
];

/** Quick-pick solid icons on the add form (the + button searches thousands more). */
export const AUTOPAY_QUICK_ICONS = ['house', 'building-columns', 'tv', 'chart-line', 'bolt', 'shield-halved'];
