import { MERCHANT_KEYWORDS } from '../constants/merchants';
import { todayKey, nowTime } from './date';
import { extractWhen } from './whenParser';

const PAYMENT_WORDS = { upi: 'UPI', gpay: 'UPI', 'google pay': 'UPI', phonepe: 'UPI', paytm: 'UPI', cash: 'Cash', card: 'Card', credit: 'Card', debit: 'Card', 'net banking': 'Net Banking', netbanking: 'Net Banking', wallet: 'Wallet' };

const STOP = new Set(['i', 'spent', 'spend', 'paid', 'pay', 'on', 'for', 'at', 'from', 'the', 'a', 'an', 'to', 'of', 'ka', 'ki', 'ke', 'pe', 'par', 'mein', 'me', 'rs', 'rupees', 'rupee', 'inr', 'by', 'via', 'using', 'with', 'kal', 'yesterday', 'today', 'aaj', 'mangaya', 'liya', 'diya', 'kiya', 'kharcha', 'and', 'aur', 'then', 'upi', 'cash', 'card', 'gpay', 'phonepe', 'paytm', 'wallet']);

// ---- spoken numbers → digits ("two hundred fifty" → 250, "1.5 lakh" → 150000) ----
const UNITS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const SCALES = { hundred: 100, thousand: 1000, k: 1000, lakh: 100000, lakhs: 100000, lac: 100000 };

function wordsToNumbers(text) {
  const tokens = text.split(/(\s+)/);
  const out = [];
  let total = 0;
  let current = 0;
  let inNumber = false;
  const flush = () => {
    if (inNumber) { out.push(String(total + current)); inNumber = false; }
    total = 0; current = 0;
  };
  for (const tok of tokens) {
    const w = tok.toLowerCase();
    if (/^\s+$/.test(tok)) { if (!inNumber) out.push(tok); continue; }
    if (w in UNITS) { current += UNITS[w]; inNumber = true; }
    else if (w in TENS) { current += TENS[w]; inNumber = true; }
    else if (w === 'hundred' && inNumber) { current = (current || 1) * 100; }
    else if ((w === 'thousand' || w === 'lakh' || w === 'lakhs' || w === 'lac') && inNumber) { total += (current || 1) * SCALES[w]; current = 0; }
    else if (w === 'and' && inNumber) { /* "two hundred and fifty" */ }
    else { const was = inNumber; flush(); if (was) out.push(' '); out.push(tok); }
  }
  flush();
  return out.join('').replace(/\s+/g, ' ');
}

/** Clean up what speech recognition produces: "₹1,200", "Rs. 250", "1.5k", "2 lakh". */
function normalise(text) {
  let t = ` ${text.toLowerCase()} `;
  t = wordsToNumbers(t);
  t = t.replace(/(\d),(?=\d)/g, '$1'); // 1,200 → 1200 (Indian grouping too: 1,00,000)
  t = t.replace(/₹|\brs\.?|\binr\b/g, ' ');
  t = t.replace(/(\d+(?:\.\d+)?)\s*(k|thousand)\b/g, (_, n) => String(Math.round(Number(n) * 1000)));
  t = t.replace(/(\d+(?:\.\d+)?)\s*(lakh|lakhs|lac)\b/g, (_, n) => String(Math.round(Number(n) * 100000)));
  return t.replace(/\s+/g, ' ').trim();
}

const hasLetters = (s) => s.split(/\s+/).some((w) => /[a-z]/.test(w) && !STOP.has(w));

/** Split a chunk with several amounts ("coffee 250 blinkit 600" / "250 coffee 600 blinkit") into one piece per amount. */
function splitByAmounts(chunk) {
  const nums = [...chunk.matchAll(/\d+(?:\.\d+)?/g)];
  if (nums.length <= 1) return [chunk];
  const before = chunk.slice(0, nums[0].index);
  const wordFirst = hasLetters(before); // "coffee 250 …" vs "250 on coffee …"
  return nums.map((m, i) => {
    if (wordFirst) {
      const start = i === 0 ? 0 : nums[i - 1].index + nums[i - 1][0].length;
      return chunk.slice(start, m.index + m[0].length);
    }
    const end = i + 1 < nums.length ? nums[i + 1].index : chunk.length;
    return chunk.slice(m.index, end);
  });
}

/**
 * Fallback parser used when the AI backend is unavailable.
 * Handles "coffee 250", "Spent ₹250 on coffee and ₹600 on Blinkit, paid by UPI",
 * "I spent 1,200 on Swiggy", "two hundred fifty on coffee", simple Hinglish like "Kal Swiggy pe 500",
 * and dates/times like "yesterday at 3 pm", "on 25th November", "shaam 7 baje".
 */
export function parseOffline(text) {
  // When it happened: said in the note ("yesterday at 3 pm", "25 Nov"), otherwise today and now.
  // Those words are taken out first, so "at 3 pm" isn't read as a ₹3 expense.
  const { date, time, rest: t } = extractWhen(normalise(text || ''), todayKey(), nowTime());

  let paymentMode = 'UPI';
  for (const [word, mode] of Object.entries(PAYMENT_WORDS)) {
    if (new RegExp(`\\b${word}\\b`).test(t)) { paymentMode = mode; break; }
  }

  const chunks = t.split(/\band\b|\baur\b|\bthen\b|[,;+&]/).map((c) => c.trim()).filter(Boolean).flatMap(splitByAmounts);
  const results = [];
  for (const chunk of chunks) {
    const num = chunk.match(/\d+(?:\.\d+)?/);
    if (!num) continue;
    const amount = Math.round(Number(num[0]) * 100) / 100;
    if (!(amount > 0)) continue;

    let match = null;
    for (const [kw, info] of Object.entries(MERCHANT_KEYWORDS)) {
      if (new RegExp(`\\b${kw}`).test(chunk)) { match = info; break; }
    }
    const word = chunk.replace(num[0], ' ').split(/\s+/).find((w) => /[a-z]/.test(w) && !STOP.has(w));

    results.push({
      amount,
      category: match?.category || 'Other',
      merchant: match?.merchant || (word ? word[0].toUpperCase() + word.slice(1) : 'Expense'),
      payment_mode: paymentMode,
      date,
      time,
    });
  }
  return results;
}
