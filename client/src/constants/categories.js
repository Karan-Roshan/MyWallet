/** Built-in categories. `fa` names a Font Awesome icon (see components/common/CategoryIcon.jsx). */
export const DEFAULT_CATEGORIES = [
  { id: 'food', name: 'Food & Drink', fa: 'bowl-food', color: '#f97316' },
  { id: 'shopping', name: 'Shopping', fa: 'cart-shopping', color: '#ec4899' },
  { id: 'transportation', name: 'Transportation', fa: 'bus', color: '#3b82f6' },
  { id: 'bills', name: 'Bills', fa: 'receipt', color: '#eab308' },
  { id: 'education', name: 'Education', fa: 'book', color: '#6366f1' },
  { id: 'health', name: 'Health', fa: 'briefcase-medical', color: '#ef4444' },
  { id: 'phone', name: 'Phone', fa: 'mobile-retro', color: '#14b8a6' },
  { id: 'subscriptions', name: 'Subscriptions', fa: 'tv', color: '#8b5cf6' },
  { id: 'other', name: 'Other', fa: 'ellipsis', color: '#64748b' },
];

/** Old category names → new ones, applied to saved records on load. */
export const RENAMED_CATEGORIES = { Food: 'Food & Drink', Travel: 'Transportation', Groceries: 'Shopping', Entertainment: 'Other' };

export const AUTOPAY_CATEGORIES = ['Rent', 'EMI', 'Subscriptions', 'SIP', 'Insurance', 'Bills', 'Other'];

export const PAYMENT_MODES = ['UPI', 'Cash', 'Card', 'Net Banking', 'Wallet'];

/** Built-in payment methods. Users can add their own (e.g. "HDFC Credit Card"). */
export const DEFAULT_PAYMENT_METHODS = [
  { id: 'upi', name: 'UPI', type: 'UPI', icon: '📱', color: '#6366f1' },
  { id: 'cash', name: 'Cash', type: 'Cash', icon: '💵', color: '#16a34a' },
  { id: 'card', name: 'Card', type: 'Card', icon: '💳', color: '#f97316' },
  { id: 'netbanking', name: 'Net Banking', type: 'Net Banking', icon: '🏦', color: '#0ea5e9' },
  { id: 'wallet', name: 'Wallet', type: 'Wallet', icon: '👛', color: '#ec4899' },
];

export const PAYMENT_TYPES = [
  { type: 'UPI', icon: '📱' },
  { type: 'Card', icon: '💳' },
  { type: 'Cash', icon: '💵' },
  { type: 'Net Banking', icon: '🏦' },
  { type: 'Wallet', icon: '👛' },
];
