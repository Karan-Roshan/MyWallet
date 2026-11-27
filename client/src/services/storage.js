import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, isFirebaseEnabled } from '../config/firebase';
import { apiGet, apiPut } from './api';
import { mergeUserData } from '../utils/merge';

/**
 * User data shape:
 * {
 *   setupDone: boolean,
 *   months: { 'YYYY-MM': { income, savingsGoal, autopays: [{ id, name, amount, date, category }] } },
 *   expenses: [{ id, type: 'expense'|'income', amount, category, merchant, payment_mode, date, note }],
 *   customCategories: [{ id, name, icon, color }]
 * }
 */
export const emptyUserData = () => ({ setupDone: false, profile: {}, months: {}, autopays: [], endedAutopays: [], expenses: [], customCategories: [], categoryOverrides: {}, hiddenCategories: [], customPaymentMethods: [], paymentOverrides: {}, hiddenPaymentMethods: [], defaultPaymentMethod: 'UPI' });

const localKey = (uid) => `rozkharcha:data:${uid}`;

const localRepo = {
  async load(uid) {
    try {
      const raw = localStorage.getItem(localKey(uid));
      return raw ? { ...emptyUserData(), ...JSON.parse(raw) } : emptyUserData();
    } catch {
      return emptyUserData();
    }
  },
  async save(uid, data) {
    try { localStorage.setItem(localKey(uid), JSON.stringify(data)); } catch { /* storage full or blocked */ }
  },
};

const firestoreRepo = {
  async load(uid) {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? { ...emptyUserData(), ...snap.data() } : emptyUserData();
  },
  async save(uid, data) {
    await setDoc(doc(db, 'users', uid), data);
  },
};

/**
 * MongoDB (Atlas) through the MyWallet server, for users logged in with an emailed code (they have a session token).
 * Every save says which version it builds on; if another device saved first, the two copies are merged
 * (nothing is lost) and saved again. A copy is kept in this browser as a fallback.
 */
const SAVE_DELAY = 600;
const pending = new Map(); // uid → timer
const versions = new Map(); // uid → server version this device last saw
const listeners = new Set(); // (uid, data) => void — called when a newer copy arrives from another device

/** DataContext subscribes to replace its data when another device's changes are merged in. */
export const onRemoteData = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const emitRemote = (uid, data) => listeners.forEach((fn) => fn(uid, data));

async function pushWithMerge(user, data, attempt = 0) {
  try {
    const r = await apiPut('/data', { data, baseVersion: versions.get(user.uid) ?? 0 }, user.token);
    versions.set(user.uid, r.version);
    return data;
  } catch (err) {
    if (err.code !== 'CONFLICT' || attempt > 3) throw err;
    // Another device saved first: merge its copy with ours, show the result, and save the merge.
    const merged = mergeUserData(err.body?.data, data);
    versions.set(user.uid, err.body?.version ?? 0);
    await localRepo.save(user.uid, merged);
    emitRemote(user.uid, merged);
    return pushWithMerge(user, merged, attempt + 1);
  }
}

const mongoRepo = {
  async load(user) {
    const local = await localRepo.load(user.uid);
    try {
      const { data, version } = await apiGet('/data', user.token);
      versions.set(user.uid, version || 0);
      if (data) {
        const merged = { ...emptyUserData(), ...data };
        await localRepo.save(user.uid, merged);
        return merged;
      }
      // First time on MongoDB: upload whatever was saved in this browser.
      if (local.setupDone || local.expenses.length) await pushWithMerge(user, local);
      return local;
    } catch (err) {
      console.info('Using data saved in this browser:', err.message);
      return local;
    }
  },
  async save(user, data) {
    await localRepo.save(user.uid, data);
    clearTimeout(pending.get(user.uid));
    pending.set(user.uid, setTimeout(() => {
      pending.delete(user.uid);
      pushWithMerge(user, data).catch((err) => console.info('Saved in this browser only for now:', err.message));
    }, SAVE_DELAY));
  },
  /** Pick up changes made on another device (called when this tab comes back into view). */
  async refresh(user) {
    if (pending.has(user.uid)) return; // our own save is about to go out; it will merge if needed
    try {
      const { data, version } = await apiGet('/data', user.token);
      if (data && version > (versions.get(user.uid) ?? 0)) {
        versions.set(user.uid, version);
        const fresh = { ...emptyUserData(), ...data };
        await localRepo.save(user.uid, fresh);
        emitRemote(user.uid, fresh);
      }
    } catch { /* offline: keep what we have */ }
  },
};

/** Picks where this user's data lives. */
export const storage = {
  refresh: (user) => (!isFirebaseEnabled && user.token ? mongoRepo.refresh(user) : Promise.resolve()),
  load: (user) => (isFirebaseEnabled ? firestoreRepo.load(user.uid) : user.token ? mongoRepo.load(user) : localRepo.load(user.uid)),
  save: (user, data) => (isFirebaseEnabled ? firestoreRepo.save(user.uid, data) : user.token ? mongoRepo.save(user, data) : localRepo.save(user.uid, data)),
};
