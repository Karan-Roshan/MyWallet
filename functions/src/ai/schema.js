export const CATEGORIES = ['Food & Drink', 'Shopping', 'Transportation', 'Bills', 'Education', 'Health', 'Phone', 'Subscriptions', 'Other'];

/** JSON schema the AI must follow (structured outputs). */
export const expenseSchema = {
  type: 'object',
  properties: {
    expenses: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          amount: { type: 'number' },
          category: { type: 'string', enum: CATEGORIES },
          merchant: { type: 'string' },
          payment_mode: { type: 'string', enum: ['UPI', 'Cash', 'Card', 'Net Banking', 'Wallet'] },
          date: { type: 'string', format: 'date' },
          time: { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$' },
        },
        required: ['amount', 'category', 'merchant', 'payment_mode', 'date', 'time'],
        additionalProperties: false,
      },
    },
  },
  required: ['expenses'],
  additionalProperties: false,
};
