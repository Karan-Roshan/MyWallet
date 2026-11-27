/**
 * MyWallet server: emails login codes, stores data in MongoDB, and (in production) serves the website.
 *   Local:      npm run mail  → http://127.0.0.1:8787  (the Vite dev server forwards /api/* here)
 *   Production: npm start (repo root) → serves client/dist + the API under /api on $PORT (e.g. Render)
 * Settings come from functions/.env locally, or from the host's environment variables in production.
 */
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import express from 'express';
import cors from 'cors';
import { getMailer } from '../utils/mailer.js';
import { otpEmail } from '../utils/otpEmail.js';
import { connectDb, dbStatus, isDbReady, loadUserData, saveUserData, userExists } from '../db/mongo.js';
import { createSession, requireSession } from '../auth/session.js';

const here = path.dirname(fileURLToPath(import.meta.url));
try { process.loadEnvFile(path.join(here, '../../.env')); } catch { /* no .env yet */ }

const PORT = Number(process.env.PORT || process.env.MAIL_PORT || 8787);
const HOST = process.env.PORT ? '0.0.0.0' : '127.0.0.1'; // hosts like Render set PORT
const OTP_TTL_MS = 10 * 60 * 1000;
const RESEND_AFTER_MS = 30 * 1000;
const MAX_ATTEMPTS = 5;
const EMAIL_RE = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i;
const emailConfigured = () => process.env.MAIL_TRANSPORT === 'log' || Boolean(process.env.BREVO_API_KEY) || Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
const hash = (code) => crypto.createHash('sha256').update(code).digest('hex');

/** email → { hash, sentAt, expiresAt, attempts } — codes are kept hashed, in memory only. */
const codes = new Map();

const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: true }));
app.use(express.json({ limit: '5mb' })); // user data can include a profile photo

/** API routes: served at /api/* (production) and /* (local dev, where Vite strips /api). */
const api = express.Router();

api.get('/health', (_req, res) => res.json({ ok: true, email: emailConfigured(), db: dbStatus().state }));

api.post('/otp/send', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (!emailConfigured()) return res.status(503).json({ error: 'Email sending is not set up yet.', code: 'EMAIL_NOT_CONFIGURED' });

  const prev = codes.get(email);
  if (prev && Date.now() - prev.sentAt < RESEND_AFTER_MS) {
    const wait = Math.ceil((RESEND_AFTER_MS - (Date.now() - prev.sentAt)) / 1000);
    return res.status(429).json({ error: `Please wait ${wait} seconds before asking for another code.` });
  }

  const code = String(crypto.randomInt(100000, 1000000));
  try {
    const { subject, text, html } = otpEmail(code);
    await getMailer().sendMail({ from: process.env.MAIL_FROM || `MyWallet <${process.env.SMTP_USER}>`, to: email, subject, text, html });
  } catch (err) {
    console.error('Could not send email:', err.message);
    return res.status(502).json({ error: 'Couldn’t send the email. Check the email settings on the server.', code: 'EMAIL_SEND_FAILED' });
  }
  codes.set(email, { hash: hash(code), sentAt: Date.now(), expiresAt: Date.now() + OTP_TTL_MS, attempts: 0 });
  console.log(`Code sent to ${email}`);
  return res.json({ ok: true, emailed: true });
});

api.post('/otp/verify', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const code = String(req.body?.code || '').trim();
  const entry = codes.get(email);
  if (!entry) return res.status(400).json({ error: 'Please request a new code.' });
  if (Date.now() > entry.expiresAt || entry.attempts >= MAX_ATTEMPTS) {
    codes.delete(email);
    return res.status(400).json({ error: 'This code has expired. Please request a new one.' });
  }
  if (hash(code) !== entry.hash) {
    entry.attempts += 1;
    const left = MAX_ATTEMPTS - entry.attempts;
    return res.status(400).json({ error: left > 0 ? `Incorrect code. ${left} attempt${left === 1 ? '' : 's'} left.` : 'Too many wrong attempts. Please request a new code.' });
  }
  codes.delete(email);
  // A signed session lets this user read/write only their own data in MongoDB.
  let token = null;
  try { token = createSession(email); } catch (err) { console.error(err.message); }
  return res.json({ ok: true, token, db: isDbReady() });
});

// ---------- MongoDB: per-user data ----------
const needDb = (_req, res, next) => (isDbReady() ? next() : res.status(503).json({ error: 'Database not connected.', code: 'DB_UNAVAILABLE' }));

/** Does an account exist for this email? (used by Log in / Sign up) */
api.post('/account/exists', needDb, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  return res.json({ exists: await userExists(email) });
});

/** Load the logged-in user's data (null if they have none yet). */
api.get('/data', needDb, requireSession, async (req, res) => {
  try { return res.json(await loadUserData(req.email)); }
  catch (err) { console.error('load failed', err.message); return res.status(500).json({ error: 'Couldn’t load your data.' }); }
});

/** Save the logged-in user's data. Refused (409 + the newer copy) if another device saved first. */
api.put('/data', needDb, requireSession, async (req, res) => {
  const data = req.body?.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return res.status(400).json({ error: 'Invalid data.' });
  try {
    const r = await saveUserData(req.email, data, req.body?.baseVersion);
    return r.conflict ? res.status(409).json({ error: 'Changed on another device.', code: 'CONFLICT', data: r.data, version: r.version }) : res.json(r);
  }
  catch (err) { console.error('save failed', err.message); return res.status(500).json({ error: 'Couldn’t save your data.' }); }
});

// AI expense reading (only if an Anthropic key is set; otherwise the app uses its built-in reader).
api.post('/parse-expenses', async (req, res) => {
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: 'AI not configured' });
  const { parseExpensesHandler } = await import('../ai/parseExpenses.js');
  return parseExpensesHandler(req, res);
});

app.use('/api', api);
app.use(api);

// Production: serve the built website (client/dist), and send every other page to index.html (React Router).
const dist = path.join(here, '../../../client/dist');
if (fs.existsSync(path.join(dist, 'index.html'))) {
  app.use(express.static(dist, { index: false, maxAge: '1h' }));
  app.get('*', (req, res, next) => (req.path.startsWith('/api/') ? next() : res.sendFile(path.join(dist, 'index.html'))));
  console.log('Serving the website from client/dist');
}

if (process.env.MONGODB_URI && process.env.MONGODB_URI.includes('<db_password>')) {
  console.log('MongoDB: replace <db_password> in MONGODB_URI (functions/.env) with your database user\'s password.');
} else if (process.env.MONGODB_URI) {
  connectDb(process.env.MONGODB_URI)
    .then(() => console.log('Connected to MongoDB ✔'))
    .catch((err) => console.error('MongoDB connection failed:', err.message, '\n→ Check MONGODB_URI (password) and Atlas → Network Access (allow your IP).'));
} else {
  console.log('MongoDB is NOT set up: add MONGODB_URI to functions/.env (data stays in the browser until then).');
}

app.listen(PORT, HOST, () => {
  console.log(`MyWallet server on http://${HOST}:${PORT}`);
  console.log(emailConfigured()
    ? `Sending login codes ${process.env.BREVO_API_KEY ? 'with Brevo' : 'from ' + process.env.SMTP_USER}`
    : 'Email is NOT set up: add SMTP_USER and SMTP_PASS to functions/.env (codes will show on screen until then).');
});
