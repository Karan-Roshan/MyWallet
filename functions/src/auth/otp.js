import crypto from 'node:crypto';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { getMailer } from '../utils/mailer.js';

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const hash = (code) => crypto.createHash('sha256').update(code).digest('hex');

/** POST /otp/send { email } — emails a 6-digit code (stored hashed, expires in 10 min). */
export async function sendOtpHandler(req, res) {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Enter a valid email' });

  const ref = getFirestore().collection('otps').doc(email);
  const existing = await ref.get();
  if (existing.exists && Date.now() - existing.data().sentAt < 30_000) {
    return res.status(429).json({ error: 'Please wait 30 seconds before requesting another code' });
  }

  const code = String(crypto.randomInt(100000, 1000000));
  await ref.set({ hash: hash(code), sentAt: Date.now(), expiresAt: Date.now() + OTP_TTL_MS, attempts: 0 });

  await getMailer().sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject: `Your MyWallet code: ${code}`,
    text: `Your MyWallet login code is ${code}. It expires in 10 minutes.`,
  });
  return res.json({ ok: true });
}

/** POST /otp/verify { email, code, name? } → { token } (Firebase custom token). */
export async function verifyOtpHandler(req, res) {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const code = String(req.body?.code || '').trim();
  const ref = getFirestore().collection('otps').doc(email);
  const snap = await ref.get();
  if (!snap.exists) return res.status(400).json({ error: 'Request a new code' });

  const otp = snap.data();
  if (Date.now() > otp.expiresAt || otp.attempts >= MAX_ATTEMPTS) {
    await ref.delete();
    return res.status(400).json({ error: 'Code expired. Request a new one' });
  }
  if (hash(code) !== otp.hash) {
    await ref.update({ attempts: FieldValue.increment(1) });
    return res.status(400).json({ error: 'Incorrect OTP. Please try again.' });
  }
  await ref.delete();

  const auth = getAuth();
  // Sign up sends a name; use it for new accounts (log in leaves existing accounts unchanged).
  const name = String(req.body?.name || '').trim().slice(0, 40);
  const user = await auth.getUserByEmail(email).catch(() => auth.createUser({ email, emailVerified: true, ...(name && { displayName: name }) }));
  const token = await auth.createCustomToken(user.uid);
  return res.json({ token });
}
