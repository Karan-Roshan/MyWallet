/**
 * MongoDB (Atlas) storage for MyWallet.
 * One document per user, keyed by email; `data` holds everything the app stores for that user
 * (profile, monthly budgets, expenses, autopays, categories, payment methods, …).
 */
import mongoose from 'mongoose';

const userDataSchema = new mongoose.Schema(
  {
    _id: { type: String }, // the user's email (lower-case)
    data: { type: mongoose.Schema.Types.Mixed, default: {} },
    version: { type: Number, default: 0 }, // +1 on every save; stops one device overwriting another
  },
  { timestamps: true, minimize: false, versionKey: false },
);
const UserData = mongoose.models.UserData || mongoose.model('UserData', userDataSchema, 'userdata');

let state = 'off'; // off | connecting | ready | error
let lastError = null;

export const dbStatus = () => ({ state, error: lastError });
export const isDbReady = () => state === 'ready';

export async function connectDb(uri) {
  if (!uri) { state = 'off'; return; }
  state = 'connecting';
  try {
    await mongoose.connect(uri, { dbName: process.env.MONGODB_DB || 'mywallet', serverSelectionTimeoutMS: 10000 });
    state = 'ready';
    lastError = null;
  } catch (err) {
    state = 'error';
    lastError = err.message;
    throw err;
  }
}

/** { data, version } — data is null for a new user. */
export async function loadUserData(email) {
  const doc = await UserData.findById(email).lean();
  return doc ? { data: doc.data, version: doc.version || 0 } : { data: null, version: 0 };
}

/**
 * Save only if nobody else saved since `baseVersion` (optimistic locking).
 * Returns { ok: true, version } or { conflict: true, data, version } with the newer copy to merge.
 */
export async function saveUserData(email, data, baseVersion) {
  const current = await UserData.findById(email).lean();
  if (!current) {
    try {
      await UserData.create({ _id: email, data, version: 1 });
      return { ok: true, version: 1 };
    } catch (err) {
      if (err.code !== 11000) throw err; // created at the same moment by another device → treat as conflict
    }
  } else if (baseVersion != null && baseVersion === (current.version || 0)) {
    const r = await UserData.updateOne({ _id: email, version: current.version || 0 }, { $set: { data }, $inc: { version: 1 } });
    if (r.matchedCount === 1) return { ok: true, version: (current.version || 0) + 1 };
  }
  const latest = await UserData.findById(email).lean();
  return { conflict: true, data: latest?.data ?? null, version: latest?.version || 0 };
}

export async function userExists(email) {
  return Boolean(await UserData.exists({ _id: email }));
}
