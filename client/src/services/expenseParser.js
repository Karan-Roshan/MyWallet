import { apiPost } from './api';
import { parseOffline } from '../utils/offlineParser';
import { todayKey, nowTime } from '../utils/date';

/**
 * Turns free text ("Spent 250 on coffee and 600 on Blinkit") into expense objects.
 * Each one gets the date and time said in the note, or today and now if none was said.
 * Tries the AI backend first; falls back to the offline keyword parser.
 * The AI key lives only on the backend.
 */
export async function parseExpenses(text) {
  try {
    const { expenses } = await apiPost('/parse-expenses', { text, today: todayKey(), now: nowTime() });
    // Anything without a date/time happened today, now.
    if (Array.isArray(expenses) && expenses.length) return { expenses: expenses.map((e) => ({ ...e, date: e.date || todayKey(), time: e.time || nowTime() })), source: 'ai' };
  } catch (err) {
    console.info('AI parser unavailable, using offline parser:', err.message);
  }
  return { expenses: parseOffline(text), source: 'offline' };
}
