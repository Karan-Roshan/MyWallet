import { apiPost } from './api';
import { parseOffline } from '../utils/offlineParser';
import { todayKey } from '../utils/date';

/**
 * Turns free text ("Spent 250 on coffee and 600 on Blinkit") into expense objects.
 * Tries the AI backend first; falls back to the offline keyword parser.
 * The AI key lives only on the backend.
 */
export async function parseExpenses(text) {
  try {
    const { expenses } = await apiPost('/parse-expenses', { text, today: todayKey() });
    if (Array.isArray(expenses) && expenses.length) return { expenses, source: 'ai' };
  } catch (err) {
    console.info('AI parser unavailable, using offline parser:', err.message);
  }
  return { expenses: parseOffline(text), source: 'offline' };
}
