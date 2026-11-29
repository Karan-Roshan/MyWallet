import { addDays, toDateKey } from './date';

/**
 * Finds when a spoken expense happened ("yesterday at 3 pm", "25 November", "kal shaam 7 baje").
 * Works on text already lower-cased with spoken numbers turned into digits (see offlineParser.normalise).
 * Returns { date, time, rest }: anything not said falls back to `today` / `now`, and `rest` is the text
 * with the date/time words removed, so their numbers aren't read as amounts.
 */

const pad = (n) => String(n).padStart(2, '0');

const MONTHS = {
  january: 1, jan: 1, february: 2, feb: 2, march: 3, mar: 3, april: 4, apr: 4, may: 5, june: 6, jun: 6,
  july: 7, jul: 7, august: 8, aug: 8, september: 9, sept: 9, sep: 9, october: 10, oct: 10, november: 11, nov: 11, december: 12, dec: 12,
};
const MONTH_RE = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join('|');

const WEEKDAYS = {
  sunday: 0, ravivar: 0, monday: 1, somvar: 1, tuesday: 2, mangalvar: 2, wednesday: 3, budhvar: 3,
  thursday: 4, guruvar: 4, friday: 5, shukravar: 5, saturday: 6, shanivar: 6,
};
const WEEKDAY_RE = Object.keys(WEEKDAYS).join('|');

const ORD = '(?:st|nd|rd|th)?';
const AMPM = '(a\\.?\\s?m\\.?|p\\.?\\s?m\\.?)(?=[\\s,;]|$)';
const PART_OF_DAY = { morning: 'am', subah: 'am', afternoon: 'pm', dopahar: 'pm', evening: 'pm', shaam: 'pm', sham: 'pm', night: 'pm', raat: 'pm', rat: 'pm' };
const PART_RE = Object.keys(PART_OF_DAY).join('|');

/** A real calendar date as YYYY-MM-DD, or null (e.g. 31 February). */
function makeDate(y, m, d) {
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d ? toDateKey(dt) : null;
}

/** Day + month with no year: this year, or last year if that date hasn't come yet. */
function pastDate(today, m, d, y) {
  const year = Number(today.slice(0, 4));
  if (y) return makeDate(y < 100 ? 2000 + y : y, m, d);
  const date = makeDate(year, m, d);
  return date && date > today ? makeDate(year - 1, m, d) : date;
}

/** 24-hour "HH:MM", or null when the hour/minute aren't possible. */
function makeTime(h, min = 0, half = null) {
  let hour = Number(h);
  const minute = Number(min || 0);
  if (half === 'pm' && hour < 12) hour += 12;
  if (half === 'am' && hour === 12) hour = 0;
  return hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59 ? `${pad(hour)}:${pad(minute)}` : null;
}

export function extractWhen(text, today, now) {
  let rest = ` ${text} `;
  let date = null;
  let time = null;
  /** Use the first match of `re` (if `read` accepts it) and blank it out of the text. */
  const take = (re, read) => {
    rest = rest.replace(re, (...m) => {
      const value = read(...m);
      return value ? ' ' : m[0];
    });
  };

  // ---- dates said in full ----
  // "25 november", "25th of nov 2026"
  take(new RegExp(`\\b(?:on\\s+)?(?:the\\s+)?(\\d{1,2})${ORD}\\s+(?:of\\s+)?(${MONTH_RE})\\b(?:\\s+(\\d{4}))?`), (_, d, mon, y) => {
    if (date) return false;
    date = pastDate(today, MONTHS[mon], Number(d), y && Number(y));
    return Boolean(date);
  });
  // "november 25", "nov 25th, 2026"
  take(new RegExp(`\\b(?:on\\s+)?(${MONTH_RE})\\s+(\\d{1,2})${ORD}\\b(?:\\s*,?\\s*(\\d{4}))?`), (_, mon, d, y) => {
    if (date) return false;
    date = pastDate(today, MONTHS[mon], Number(d), y && Number(y));
    return Boolean(date);
  });
  // "25/11", "25-11-2026" (day first, as in India)
  take(/\b(?:on\s+)?(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/, (_, d, m, y) => {
    if (date) return false;
    date = pastDate(today, Number(m), Number(d), y && Number(y));
    return Boolean(date);
  });
  // "on 25th", "on the 3rd": that day this month (or last month if it hasn't come yet)
  take(/\bon\s+(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)\b/, (_, d) => {
    if (date) return false;
    const [y, m] = today.split('-').map(Number);
    let found = makeDate(y, m, Number(d));
    if (found && found > today) found = makeDate(m === 1 ? y - 1 : y, m === 1 ? 12 : m - 1, Number(d));
    date = found;
    return Boolean(date);
  });

  // ---- times ----
  // "3 pm", "3:30 p.m.", "at 11 am"
  take(new RegExp(`\\b(?:at\\s+)?(\\d{1,2})(?:[:.](\\d{2}))?\\s*${AMPM}`), (_, h, min, ap) => {
    if (time) return false;
    time = makeTime(h, min, ap.startsWith('p') ? 'pm' : 'am');
    return Boolean(time);
  });
  // "shaam 7 baje", "subah 9:30 baje", "7 baje"
  take(new RegExp(`\\b(?:(${PART_RE})\\s+)?(?:ko\\s+)?(\\d{1,2})(?:[:.](\\d{2}))?\\s*baje\\b`), (_, part, h, min) => {
    if (time) return false;
    time = makeTime(h, min, part ? (part === 'raat' || part === 'rat' || part === 'night' ? (Number(h) <= 4 ? 'am' : 'pm') : PART_OF_DAY[part]) : null);
    return Boolean(time);
  });
  // "at 7 in the evening", "at 9 morning"
  take(new RegExp(`\\bat\\s+(\\d{1,2})(?:[:.](\\d{2}))?\\s+(?:in\\s+the\\s+)?(${PART_RE})\\b`), (_, h, min, part) => {
    if (time) return false;
    time = makeTime(h, min, part === 'night' || part === 'raat' || part === 'rat' ? (Number(h) <= 4 ? 'am' : 'pm') : PART_OF_DAY[part]);
    return Boolean(time);
  });
  // "at 15:30", "at 9.15" (24-hour)
  take(/\bat\s+(\d{1,2})[:.](\d{2})\b/, (_, h, min) => {
    if (time) return false;
    time = makeTime(h, min);
    return Boolean(time);
  });

  // ---- dates said in words ----
  take(/\b(\d{1,2})\s*(?:days?|din)\s+(?:ago|before|pehle|pahle)\b/, (_, n) => {
    if (date) return false;
    date = addDays(today, -Number(n));
    return true;
  });
  take(/\b(?:day before yesterday|parso|parson)\b/, () => { if (date) return false; date = addDays(today, -2); return true; });
  take(/\b(?:yesterday|kal)\b/, () => { if (date) return false; date = addDays(today, -1); return true; });
  take(/\b(?:today|aaj)\b/, () => { if (date) return false; date = today; return true; });
  // "last monday", "on friday", "somvar ko": the most recent one (today counts unless "last" is said)
  take(new RegExp(`\\b(last\\s+|on\\s+|pichle\\s+)?(${WEEKDAY_RE})(?:\\s+ko)?\\b`), (_, how, day) => {
    if (date) return false;
    const [y, m, d] = today.split('-').map(Number);
    let back = (new Date(y, m - 1, d).getDay() - WEEKDAYS[day] + 7) % 7;
    if (back === 0 && how && /last|pichle/.test(how)) back = 7;
    date = addDays(today, -back);
    return true;
  });

  // Leftover part-of-day words alone ("this morning") don't set a time, but shouldn't become a merchant name.
  rest = rest.replace(new RegExp(`\\b(?:this|in the|ko)?\\s*(?:${PART_RE})\\b`, 'g'), ' ');

  return { date: date || today, time: time || now, rest: rest.replace(/\s+/g, ' ').trim() };
}
