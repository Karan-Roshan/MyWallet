/**
 * Signed session tokens (HMAC-SHA256), issued after a correct email code.
 * Format: base64url(payload).base64url(signature); payload = { email, exp }.
 */
import crypto from 'node:crypto';

const DAYS_30 = 30 * 24 * 60 * 60 * 1000;
const b64 = (buf) => Buffer.from(buf).toString('base64url');
const secret = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET is missing or too short in functions/.env');
  return s;
};
const sign = (body) => crypto.createHmac('sha256', secret()).update(body).digest('base64url');

export function createSession(email) {
  const body = b64(JSON.stringify({ email, exp: Date.now() + DAYS_30 }));
  return `${body}.${sign(body)}`;
}

/** Returns the email for a valid token, or null. */
export function readSession(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expected = sign(body);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const { email, exp } = JSON.parse(Buffer.from(body, 'base64url').toString());
    return exp > Date.now() ? email : null;
  } catch {
    return null;
  }
}

/** Express middleware: requires "Authorization: Bearer <token>" and sets req.email. */
export function requireSession(req, res, next) {
  const email = readSession((req.headers.authorization || '').replace(/^Bearer /, ''));
  if (!email) return res.status(401).json({ error: 'Please log in again.', code: 'SESSION_EXPIRED' });
  req.email = email;
  return next();
}
