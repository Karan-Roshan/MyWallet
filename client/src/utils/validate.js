/** Strict-enough email check: name@domain.tld, no spaces, a real-looking ending. */
export const isValidEmail = (email) => /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(String(email).trim());

const DOMAIN_FIXES = {
  'gmial.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gmaill.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gnail.com': 'gmail.com',
  'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.om': 'gmail.com', 'gmail.in': 'gmail.com', 'gmailcom': 'gmail.com',
  'yahooo.com': 'yahoo.com', 'yaho.com': 'yahoo.com', 'yahoo.co': 'yahoo.com', 'hotmial.com': 'hotmail.com', 'hotmail.co': 'hotmail.com',
  'outlok.com': 'outlook.com', 'outlook.co': 'outlook.com', 'icloud.co': 'icloud.com', 'rediffmail.co': 'rediffmail.com',
};

/** "karan@gmial.com" → "karan@gmail.com" (or null if nothing to suggest). */
export function suggestEmail(email) {
  const [user, domain] = String(email).trim().toLowerCase().split('@');
  if (!user || !domain) return null;
  const fix = DOMAIN_FIXES[domain];
  return fix ? `${user}@${fix}` : null;
}

/** Error message for an email, or null when it's fine. */
export function emailError(email) {
  const e = String(email).trim();
  if (!e) return 'Please enter your email address.';
  const s = suggestEmail(e);
  if (s) return { text: `Did you mean ${s}?`, suggestion: s };
  if (!isValidEmail(e)) return 'Enter a valid email address, like name@gmail.com.';
  return null;
}

/** Indian mobile number: 10 digits starting with 6–9 (spaces/dashes and a +91 prefix are ignored). */
export const cleanPhone = (p) => String(p || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
export const isValidPhone = (p) => /^[6-9]\d{9}$/.test(cleanPhone(p));
