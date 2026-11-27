/**
 * Real "Sign in with Google" using Google Identity Services (the same Google account picker other sites use).
 * Needs a free OAuth Client ID in client/.env as VITE_GOOGLE_CLIENT_ID (see README → Google sign-in).
 * Only the user's basic profile (name, email, photo) is requested.
 */
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
export const isGoogleConfigured = Boolean(GOOGLE_CLIENT_ID);

let loading;
function loadGis() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  loading ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { loading = null; reject(new Error('Couldn’t load Google sign-in. Check your internet connection.')); };
    document.head.appendChild(s);
  });
  return loading;
}

/** Opens Google's account picker and resolves with { uid, email, name, photoURL }. */
export async function signInWithGoogleAccount() {
  await loadGis();
  const token = await new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: 'openid email profile',
      prompt: 'select_account',
      callback: (r) => (r.error ? reject(new Error('Google sign-in was cancelled.')) : resolve(r.access_token)),
      error_callback: (e) => reject(new Error(e?.type === 'popup_closed' ? 'Google sign-in was cancelled.' : 'Google sign-in failed. Please try again.')),
    });
    client.requestAccessToken();
  });
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error('Couldn’t read your Google profile. Please try again.');
  const p = await res.json();
  if (!p.email || p.email_verified === false) throw new Error('This Google account has no verified email.');
  return { uid: `google-${p.sub}`, email: p.email.toLowerCase(), name: p.name || p.email.split('@')[0], photoURL: p.picture || null, provider: 'google' };
}
