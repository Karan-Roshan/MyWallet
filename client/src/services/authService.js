import { signInWithPopup, signInWithCustomToken, signOut, onAuthStateChanged } from 'firebase/auth';
import { auth, googleProvider, isFirebaseEnabled } from '../config/firebase';
import { apiPost } from './api';
import { isGoogleConfigured, signInWithGoogleAccount } from './googleAuth';

const DEMO_USER_KEY = 'rozkharcha:demoUser';
const DEMO_OTP_KEY = 'rozkharcha:demoOtp';

const normalize = (u) => u && { uid: u.uid, email: u.email, name: u.displayName || u.email?.split('@')[0], photoURL: u.photoURL };

/** Subscribes to auth changes. Returns an unsubscribe function. */
export function watchAuth(callback) {
  if (isFirebaseEnabled) return onAuthStateChanged(auth, (u) => callback(normalize(u)));
  try {
    callback(JSON.parse(localStorage.getItem(DEMO_USER_KEY)));
  } catch {
    callback(null);
  }
  return () => {};
}

/** Whether the Google button opens the real Google account picker (Firebase or a Google Client ID is set up). */
export const realGoogleSignIn = isFirebaseEnabled || isGoogleConfigured;

/**
 * Google sign-in. Uses Firebase if configured, else Google Identity Services with VITE_GOOGLE_CLIENT_ID.
 * Without either, `demoAccount` ({ email, name }) from the demo dialog is used.
 */
export async function loginWithGoogle(demoAccount) {
  if (isFirebaseEnabled) return normalize((await signInWithPopup(auth, googleProvider)).user);
  if (isGoogleConfigured) return setDemoUser(await signInWithGoogleAccount());
  const email = demoAccount.email.trim().toLowerCase();
  return setDemoUser({ uid: `demo-${email}`, email, name: demoAccount.name?.trim() || email.split('@')[0], provider: 'google-demo' });
}

/** Sends an OTP to the email. In demo mode the code is returned so the UI can show it. */
/**
 * Whether an account already exists for this email. Demo mode: data saved in this browser.
 * With Firebase it can't be checked from the browser, so it returns null (unknown).
 */
export async function accountExists(email) {
  if (isFirebaseEnabled) return null;
  try {
    const { exists } = await apiPost('/account/exists', { email }); // MongoDB, when connected
    if (exists) return true;
  } catch { /* server/database not available: check this browser */ }
  try { return Boolean(localStorage.getItem(`rozkharcha:data:demo-${email}`)); } catch { return null; }
}

export async function sendOtp(email) {
  if (isFirebaseEnabled) {
    const res = await apiPost('/otp/send', { email });
    return { demoCode: res.code || null };
  }
  // The server makes the code: it emails it, or returns it to show on screen when email isn't set up…
  try {
    const res = await apiPost('/otp/send', { email });
    sessionStorage.setItem(DEMO_OTP_KEY, JSON.stringify({ email, emailed: true }));
    return { demoCode: res.code || null, emailed: Boolean(res.emailed) };
  } catch (err) {
    if (!err.unavailable) throw err; // e.g. "wait 30 seconds", invalid email, sending failed
  }
  // …or, with no server at all, make one in the browser and show it.
  const code = Array.from({ length: 6 }, () => 1 + Math.floor(Math.random() * 9)).join(''); // digits 1–9
  sessionStorage.setItem(DEMO_OTP_KEY, JSON.stringify({ email, code }));
  return { demoCode: code, emailed: false };
}

export async function verifyOtp(email, code, name) {
  if (isFirebaseEnabled) {
    const { token } = await apiPost('/otp/verify', { email, code, name });
    return normalize((await signInWithCustomToken(auth, token)).user);
  }
  const saved = JSON.parse(sessionStorage.getItem(DEMO_OTP_KEY) || 'null');
  let token = null;
  if (saved?.emailed && saved.email === email) {
    // Checked by the server, which returns a session for loading/saving data in MongoDB.
    ({ token } = await apiPost('/otp/verify', { email, code }));
  } else if (!saved || saved.email !== email || saved.code !== code) {
    throw new Error('Incorrect OTP. Please try again.');
  }
  sessionStorage.removeItem(DEMO_OTP_KEY);
  return setDemoUser({ uid: `demo-${email}`, email, name: name?.trim() || email.split('@')[0], ...(token && { token }) });
}

export async function logout() {
  if (isFirebaseEnabled) return signOut(auth);
  localStorage.removeItem(DEMO_USER_KEY);
}

function setDemoUser(user) {
  localStorage.setItem(DEMO_USER_KEY, JSON.stringify(user));
  return user;
}
