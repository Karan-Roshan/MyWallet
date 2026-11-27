import { onRequest } from 'firebase-functions/v2/https';
import { setGlobalOptions } from 'firebase-functions/v2';
import express from 'express';
import cors from 'cors';
import { initializeApp } from 'firebase-admin/app';

import { parseExpensesHandler } from './src/ai/parseExpenses.js';
import { sendOtpHandler, verifyOtpHandler } from './src/auth/otp.js';
export { morningBudget, nightSummary, autopayReminder } from './src/notifications/scheduled.js';

initializeApp();
setGlobalOptions({ region: 'asia-south1', maxInstances: 10 });

const app = express();
app.use(cors({ origin: true }));
app.use(express.json({ limit: '20kb' }));

app.post('/parse-expenses', parseExpensesHandler);
app.post('/otp/send', sendOtpHandler);
app.post('/otp/verify', verifyOtpHandler);
app.get('/health', (_req, res) => res.json({ ok: true }));

export const api = onRequest(app);
