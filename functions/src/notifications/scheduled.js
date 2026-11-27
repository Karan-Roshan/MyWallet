import { onSchedule } from 'firebase-functions/v2/scheduler';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { todaySummary, monthKey, dateKey } from '../utils/budget.js';
import { chargeDateInMonth } from '../utils/autopays.js';

const TZ = 'Asia/Kolkata';
const inr = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;

/** Runs fn(uid, data) for every user that has a push token saved. */
async function forEachUser(fn) {
  const snap = await getFirestore().collection('users').get();
  await Promise.all(snap.docs.map(async (d) => {
    const data = d.data();
    if (data.fcmToken) await fn(d.id, data).catch((e) => console.error('notify failed', d.id, e.message));
  }));
}

const push = (token, title, body) => getMessaging().send({ token, notification: { title, body } });

const nowIST = () => new Date(new Date().toLocaleString('en-US', { timeZone: TZ }));

/** Every morning: "Good morning! Your budget today is ₹1,833" */
export const morningBudget = onSchedule({ schedule: '0 8 * * *', timeZone: TZ }, () =>
  forEachUser(async (_uid, data) => {
    const { budget } = todaySummary(data, nowIST());
    await push(data.fcmToken, 'Good morning!', `Your budget today is ${inr(budget)}`);
  }));

/** Every night: "Budget ₹1,833, spent ₹4,200. You overspent by ₹2,367" */
export const nightSummary = onSchedule({ schedule: '0 22 * * *', timeZone: TZ }, () =>
  forEachUser(async (_uid, data) => {
    const { budget, spent, left } = todaySummary(data, nowIST());
    const tail = left >= 0 ? `${inr(left)} left unspent` : `You overspent by ${inr(-left)}`;
    await push(data.fcmToken, "Today's summary", `Budget ${inr(budget)}, spent ${inr(spent)}. ${tail}`);
  }));

/** One day before an autopay: "Netflix ₹649 will be debited tomorrow" */
export const autopayReminder = onSchedule({ schedule: '0 9 * * *', timeZone: TZ }, () =>
  forEachUser(async (_uid, data) => {
    const tomorrow = nowIST();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const key = dateKey(tomorrow);
    // Charged on the first day of each cycle while the autopay is active.
    const due = (data.autopays || []).filter((a) => chargeDateInMonth(a, monthKey(tomorrow)) === key);
    for (const a of due) await push(data.fcmToken, 'Autopay tomorrow', `${a.name} ${inr(a.amount)} will be debited tomorrow`);
  }));

// The "80% of today's budget used" alert is triggered when an expense is saved;
// see docs/ARCHITECTURE.md for where to add it (Firestore onDocumentWritten trigger).
