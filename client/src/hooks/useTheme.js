import { useSyncExternalStore } from 'react';

const KEY = 'rozkharcha:theme';
const listeners = new Set();

/** Saved theme, or light the first time. Only 'light' or 'dark'. */
const read = () => {
  let saved;
  try { saved = localStorage.getItem(KEY); } catch { /* storage blocked */ }
  if (saved === 'light' || saved === 'dark') return saved;
  return 'light';
};

let current = read();
document.documentElement.dataset.theme = current;

export function setTheme(theme) {
  current = theme === 'dark' ? 'dark' : 'light';
  try { localStorage.setItem(KEY, current); } catch { /* storage blocked */ }
  document.documentElement.dataset.theme = current;
  listeners.forEach((l) => l());
}

/** Shared theme state: 'light' | 'dark'. */
export function useTheme() {
  const theme = useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => current,
  );
  return [theme, setTheme];
}

/** Forget the saved choice and go back to light (used by "Reset app"). */
export function resetTheme() {
  try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
  setTheme('light');
  try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
}
