import { API_BASE_URL, auth } from '../config/firebase';

const UNAVAILABLE_CODES = new Set(['EMAIL_NOT_CONFIGURED', 'DB_UNAVAILABLE']);

/**
 * Small fetch wrapper for the backend. Sends a bearer token: `token` if given (MyWallet session),
 * otherwise the Firebase ID token when signed in with Firebase.
 * Errors carry `unavailable: true` when the server isn't running or that feature isn't set up.
 */
export async function apiRequest(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  const bearer = token || (await auth?.currentUser?.getIdToken?.());
  if (bearer) headers.Authorization = `Bearer ${bearer}`;

  let res;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw Object.assign(new Error('Can’t reach the server.'), { unavailable: true });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const unavailable = (res.status >= 500 && !data.error) || UNAVAILABLE_CODES.has(data.code);
    throw Object.assign(new Error(data.error || `Request failed (${res.status})`), { status: res.status, code: data.code, unavailable, body: data });
  }
  return data;
}

export const apiPost = (path, body, token) => apiRequest('POST', path, body, token);
export const apiGet = (path, token) => apiRequest('GET', path, undefined, token);
export const apiPut = (path, body, token) => apiRequest('PUT', path, body, token);
