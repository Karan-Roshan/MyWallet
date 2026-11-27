import Anthropic from '@anthropic-ai/sdk';
import { expenseSchema, CATEGORIES } from './schema.js';

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment
const MODEL = process.env.AI_MODEL || 'claude-opus-5-5';

const SYSTEM = `You turn an Indian user's spoken or typed note about spending into structured expenses.
- The note may be English, Hindi or Hinglish ("Kal Swiggy pe 500 ka khana mangaya").
- Amounts are in rupees. "1.5k" means 1500.
- Category must be one of: ${CATEGORIES.join(', ')}. Swiggy/Zomato/coffee/restaurants/drinks are Food & Drink; Blinkit/Zepto/Instamart/BigBasket/Amazon/Flipkart/Myntra are Shopping; Uber/Ola/Rapido/bus/metro/petrol are Transportation; electricity/rent/water are Bills; books/fees/courses are Education; medicine/doctor/pharmacy are Health; mobile recharge/Jio/Airtel are Phone; movies and anything else go to Other.
- merchant is the shop, app or item in Title Case (e.g. "Coffee", "Blinkit").
- payment_mode is one of UPI, Cash, Card, Net Banking, Wallet. Default to UPI if not said.
- date is YYYY-MM-DD, relative to today's date given below. "kal"/"yesterday" means one day before today.
- Return an empty list if the note contains no expense.`;

/** POST /parse-expenses  { text, today } → { expenses: [...] } */
export async function parseExpensesHandler(req, res) {
  const text = String(req.body?.text || '').trim().slice(0, 1000);
  const today = /^\d{4}-\d{2}-\d{2}$/.test(req.body?.today) ? req.body.today : new Date().toISOString().slice(0, 10);
  if (!text) return res.status(400).json({ error: 'text is required' });

  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 2000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: { type: 'json_schema', schema: expenseSchema } },
      system: SYSTEM,
      messages: [{ role: 'user', content: `Today is ${today}.\nNote: ${text}` }],
    });

    if (response.stop_reason === 'refusal') return res.status(422).json({ error: 'Could not read that note' });
    const textBlock = response.content.find((b) => b.type === 'text');
    const { expenses = [] } = JSON.parse(textBlock?.text || '{}');
    return res.json({ expenses: expenses.filter((e) => e.amount > 0) });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return res.status(429).json({ error: 'AI is busy, try again' });
    if (err instanceof Anthropic.AuthenticationError) {
      console.error('Invalid ANTHROPIC_API_KEY');
      return res.status(503).json({ error: 'AI unavailable' });
    }
    if (err instanceof Anthropic.APIError) {
      console.error('AI API error', err.status, err.message);
      return res.status(502).json({ error: 'AI unavailable' });
    }
    console.error('parse-expenses failed', err);
    return res.status(500).json({ error: 'Parsing failed' });
  }
}
