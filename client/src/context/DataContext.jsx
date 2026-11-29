import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { storage, emptyUserData, onRemoteData } from '../services/storage';
import { capitalizeFirst } from '../utils/format';
import { DEFAULT_CATEGORIES, DEFAULT_PAYMENT_METHODS, RENAMED_CATEGORIES } from '../constants/categories';
import { toMonthKey, todayKey, nowTime } from '../utils/date';
import { activeInMonth, activeUntil } from '../utils/autopays';
import { savedInMonth, withRoundUp } from '../utils/budget';
import { uid } from '../utils/format';

/** Built-in methods (minus deleted ones, with edits applied) followed by the user's own. */
function listPaymentMethods(d) {
  const hidden = new Set(d.hiddenPaymentMethods || []);
  const builtIn = DEFAULT_PAYMENT_METHODS.filter((m) => !hidden.has(m.id)).map((m) => ({ ...m, ...(d.paymentOverrides?.[m.id] || {}) }));
  return [...builtIn, ...(d.customPaymentMethods || [])];
}

/** Built-in categories (minus deleted ones, with edits applied) + the user's own; A–Z with "Other" last. */
function listCategories(d) {
  const hidden = new Set(d.hiddenCategories || []);
  const builtIn = DEFAULT_CATEGORIES.filter((c) => !hidden.has(c.id)).map((c) => ({ ...c, ...(d.categoryOverrides?.[c.id] || {}) }));
  return [...builtIn, ...(d.customCategories || [])].sort((a, b) => {
    if (a.id === 'other') return 1;
    if (b.id === 'other') return -1;
    return a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
  });
}

/**
 * One-time move from per-month autopay copies (old format) to a single list of autopays with a start date.
 * The same autopay (by name) in several months becomes one; it starts on the day it was added,
 * or on the 1st of the first month it appeared in.
 */
function migrateAutopays(d) {
  if (Array.isArray(d.autopays) && d.autopaysMigrated) return d;
  const byName = new Map();
  Object.keys(d.months || {}).sort().forEach((mk) => {
    (d.months[mk].autopays || []).forEach((a) => {
      const key = a.name.trim().toLowerCase();
      const startDate = a.addedOn || `${mk}-01`;
      const prev = byName.get(key);
      if (!prev) byName.set(key, { ...a, startDate, endDate: null });
      else byName.set(key, { ...prev, ...a, id: prev.id, startDate: prev.startDate < startDate ? prev.startDate : startDate, endDate: null });
    });
  });
  const autopays = [...(d.autopays || []), ...[...byName.values()].map(({ addedOn, ...a }) => a)]; // eslint-disable-line no-unused-vars
  const months = Object.fromEntries(Object.entries(d.months || {}).map(([k, v]) => { const { autopays: _old, ...rest } = v; return [k, rest]; })); // eslint-disable-line no-unused-vars
  return { ...d, months, autopays, autopaysMigrated: true };
}

/**
 * Autopays whose last cycle is over are removed from the list automatically.
 * They're kept in `endedAutopays` only so past days' budgets stay exactly as they were.
 */
function archiveEndedAutopays(d, today = todayKey()) {
  const ended = (d.autopays || []).filter((a) => { const until = activeUntil(a); return until && until < today; });
  if (!ended.length) return d;
  const ids = new Set(ended.map((a) => a.id));
  return { ...d, autopays: d.autopays.filter((a) => !ids.has(a.id)), endedAutopays: [...(d.endedAutopays || []), ...ended] };
}

/** Remember deliberate deletions so syncing with another device never brings them back. */
/** "report file printout" → "Report file printout" (only the fields that were given). */
const tidyText = (e) => Object.fromEntries(['merchant', 'note'].filter((k) => typeof e[k] === 'string').map((k) => [k, capitalizeFirst(e[k].trim())]));
const markDeleted = (d, id) => { d.deletedIds = [...new Set([...(d.deletedIds || []), id])]; };
const unmarkDeleted = (d, id) => { d.deletedIds = (d.deletedIds || []).filter((x) => x !== id); };

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const { user } = useAuth();
  const [data, setData] = useState(emptyUserData());
  const [ready, setReady] = useState(false);
  const [month, setMonth] = useState(toMonthKey());
  const loadedFor = useRef(null);

  useEffect(() => {
    if (!user) { setReady(false); loadedFor.current = null; return; }
    setReady(false);
    storage.load(user).then((d) => {
      // Move records from renamed/removed categories (Food → Food & Drink, Travel → Transportation, Groceries → Shopping, Entertainment → Other).
      // Skipped for names that are categories now (e.g. if the user renamed one back to "Food").
      const current = new Set(listCategories(d).map((c) => c.name));
      const expenses = d.expenses.map((e) => (RENAMED_CATEGORIES[e.category] && !current.has(e.category) ? { ...e, category: RENAMED_CATEGORIES[e.category] } : e));
      // Older expenses were stored as paid; store them rounded up to ₹10 too (real amount kept in `paid`).
      let profile = d.profile || {};
      try {
        const fresh = JSON.parse(sessionStorage.getItem('rozkharcha:newProfile') || 'null');
        if (fresh && fresh.email === user.email) {
          profile = { ...profile, name: profile.name || fresh.name, email: profile.email || fresh.email, phone: profile.phone || fresh.phone };
          sessionStorage.removeItem('rozkharcha:newProfile');
        }
      } catch { /* ignore */ }
      setData(archiveEndedAutopays(migrateAutopays({ ...d, profile, expenses: expenses.map((e) => (e.paid == null && e.type !== 'income' ? withRoundUp(e) : e)) })));
      loadedFor.current = user.uid;
      setReady(true);
    });
  }, [user]);

  // Another device's changes (merged with ours where needed) replace what's on screen.
  const remoteCopy = useRef(null);
  useEffect(() => onRemoteData((uid, fresh) => {
    if (loadedFor.current !== uid) return;
    remoteCopy.current = fresh; // already in MongoDB; only this exact copy skips the save below
    setData(fresh);
  }), []);

  // Coming back to this tab (e.g. after using the phone): fetch the latest copy from MongoDB.
  useEffect(() => {
    if (!ready || !user) return undefined;
    const check = () => { if (document.visibilityState === 'visible') storage.refresh(user); };
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    const id = setInterval(check, 60 * 1000);
    return () => { document.removeEventListener('visibilitychange', check); window.removeEventListener('focus', check); clearInterval(id); };
  }, [ready, user]);

  // Persist on every change once loaded.
  useEffect(() => {
    if (data === remoteCopy.current) return;
    if (ready && user && loadedFor.current === user.uid) storage.save(user, data);
  }, [data, ready, user]);

  const update = useCallback((fn) => setData((prev) => fn(structuredClone(prev))), []);

  /** Autopays that count on at least one day of the month. */
  /** All autopays that counted in a month — including ones that have since ended (for budget history). */
  const autopaysFor = useCallback(
    (monthKey) => [...(data.autopays || []), ...(data.endedAutopays || [])].filter((a) => activeInMonth(a, monthKey)),
    [data.autopays, data.endedAutopays],
  );
  /** Autopays still on the list (not yet ended) that count in a month. */
  const liveAutopaysFor = useCallback((monthKey) => (data.autopays || []).filter((a) => activeInMonth(a, monthKey)), [data.autopays]);

  // Check again every hour (and when the tab comes back), so an autopay disappears the day after it ends.
  useEffect(() => {
    if (!ready) return undefined;
    const check = () => setData((d) => archiveEndedAutopays(d));
    const id = setInterval(check, 60 * 60 * 1000);
    const onVisible = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVisible); };
  }, [ready]);

  /**
   * Settings saved for exactly this month (no roll-over), with that month's autopays and income entries attached.
   * null when no budget was allocated.
   */
  const settingsFor = useCallback((monthKey) => {
    const m = data.months[monthKey];
    if (!m) return null;
    // Income entries added this month raise the budget from their date to the month's end (see utils/budget.js).
    const extraIncome = data.expenses
      .filter((e) => e.type === 'income' && e.date?.startsWith(monthKey))
      .map((e) => ({ date: e.date, amount: Number(e.amount) || 0 }));
    return { ...m, autopays: autopaysFor(monthKey), extraIncome };
  }, [data.months, data.expenses, autopaysFor]);

  /** The latest month before monthKey that has settings — used to offer "copy autopays". */
  const previousSettingsFor = useCallback((monthKey) => {
    const earlier = Object.keys(data.months).filter((k) => k < monthKey).sort().pop();
    return earlier ? { monthKey: earlier, settings: data.months[earlier] } : null;
  }, [data.months]);

  const actions = useMemo(() => ({
    saveMonthSettings: (monthKey, patch) => update((d) => {
      const current = d.months[monthKey] || { income: 0, savingsGoal: 0 };
      const { autopays: _ignored, ...rest } = patch; // eslint-disable-line no-unused-vars -- autopays live in d.autopays
      d.months[monthKey] = { ...structuredClone(current), ...rest };
      return d;
    }),
    /** Add an autopay (needs startDate; endDate optional). */
    addAutopay: (a) => update((d) => { (d.autopays ||= []).push({ id: uid(), endDate: null, ...a }); return d; }),
    /**
     * Delete an autopay. If it has already started it keeps counting until the end of its current
     * cycle (one-month life cycle) and then stops; if it hasn't started yet it is removed.
     */
    stopAutopay: (id) => update((d) => {
      const today = todayKey();
      d.autopays = (d.autopays || []).flatMap((a) => {
        if (a.id !== id) return [a];
        if (a.startDate > today) return [];
        return [{ ...a, deletedOn: today }];
      });
      return d;
    }),
    /** Undo a delete: put the autopay back exactly as it was. */
    restoreAutopay: (snapshot) => update((d) => {
      const rest = (d.autopays || []).filter((a) => a.id !== snapshot.id);
      d.autopays = [...rest, snapshot];
      d.endedAutopays = (d.endedAutopays || []).filter((a) => a.id !== snapshot.id);
      return d;
    }),
    updateProfile: (patch) => update((d) => ({ ...d, profile: { ...d.profile, ...patch } })),
    /** Wipes records, budgets, autopays, categories, payment methods and profile details. */
    // resetAt makes this reset win when syncing with another device's older copy.
    // setupDone stays true: after a reset you stay logged in and land on the (empty) Report page.
    resetAll: () => { setData({ ...emptyUserData(), setupDone: true, resetAt: Date.now() }); setMonth(toMonthKey()); },
    // A new user gets the app tour right after setup; Profile → "Take the tour" shows it again.
    completeSetup: () => update((d) => ({ ...d, setupDone: true, tourPending: true })),
    setTourPending: (on) => update((d) => ({ ...d, tourPending: on })),
    addExpenses: (items) => update((d) => {
      d.expenses.push(...items.map((e) => withRoundUp({ id: uid(), type: 'expense', createdAt: Date.now(), time: nowTime(), ...e, ...tidyText(e), amount: Number(e.amount) })));
      return d;
    }),
    updateExpense: (id, patch) => update((d) => {
      d.expenses = d.expenses.map((e) => (e.id === id ? withRoundUp({ ...e, ...patch, ...tidyText(patch), paid: Number(patch.amount ?? e.paid ?? e.amount) }) : e));
      return d;
    }),
    restoreExpense: (expense) => update((d) => { unmarkDeleted(d, expense.id); d.expenses.push(expense); return d; }),
    deleteExpense: (id) => update((d) => { d.expenses = d.expenses.filter((e) => e.id !== id); markDeleted(d, id); return d; }),
    addCategory: (cat) => update((d) => { d.customCategories.push({ id: uid(), color: '#0ea5e9', ...cat }); return d; }),
    addPaymentMethod: (m) => update((d) => { (d.customPaymentMethods ||= []).push({ id: uid(), color: '#8b5cf6', ...m }); return d; }),
    /** Edit any payment method (built-in ones are stored as overrides). Renaming updates past expenses too. */
    updatePaymentMethod: (id, patch) => update((d) => {
      const all = listPaymentMethods(d);
      const before = all.find((m) => m.id === id);
      if (!before) return d;
      const isBuiltIn = DEFAULT_PAYMENT_METHODS.some((m) => m.id === id);
      if (isBuiltIn) d.paymentOverrides = { ...(d.paymentOverrides || {}), [id]: { ...(d.paymentOverrides?.[id] || {}), ...patch } };
      else d.customPaymentMethods = (d.customPaymentMethods || []).map((m) => (m.id === id ? { ...m, ...patch } : m));
      if (patch.name && patch.name !== before.name) {
        d.expenses = d.expenses.map((e) => (e.payment_mode === before.name ? { ...e, payment_mode: patch.name } : e));
        if (d.defaultPaymentMethod === before.name) d.defaultPaymentMethod = patch.name;
      }
      return d;
    }),
    /** Delete any payment method. Past expenses keep their record. */
    deletePaymentMethod: (id) => update((d) => {
      const all = listPaymentMethods(d);
      const gone = all.find((m) => m.id === id);
      if (!gone || all.length <= 1) return d; // always keep at least one
      if (DEFAULT_PAYMENT_METHODS.some((m) => m.id === id)) d.hiddenPaymentMethods = [...new Set([...(d.hiddenPaymentMethods || []), id])];
      else { d.customPaymentMethods = (d.customPaymentMethods || []).filter((m) => m.id !== id); markDeleted(d, id); }
      if (d.defaultPaymentMethod === gone.name) d.defaultPaymentMethod = listPaymentMethods(d)[0]?.name || 'UPI';
      return d;
    }),
    /** Undo a delete. */
    restorePaymentMethod: (method, wasDefault) => update((d) => {
      if (DEFAULT_PAYMENT_METHODS.some((m) => m.id === method.id)) d.hiddenPaymentMethods = (d.hiddenPaymentMethods || []).filter((x) => x !== method.id);
      else if (!(d.customPaymentMethods || []).some((m) => m.id === method.id)) {
        unmarkDeleted(d, method.id);
        const { amount, count, ...clean } = method; // eslint-disable-line no-unused-vars
        (d.customPaymentMethods ||= []).push(clean);
      }
      if (wasDefault) d.defaultPaymentMethod = method.name;
      return d;
    }),
    setDefaultPaymentMethod: (name) => update((d) => ({ ...d, defaultPaymentMethod: name })),
    /** Edit any category (built-in ones are stored as overrides). Renaming updates expenses and autopays. */
    updateCategory: (id, patch) => update((d) => {
      const before = listCategories(d).find((c) => c.id === id);
      if (!before) return d;
      // A new icon replaces the old one (fa / iconify / emoji are alternatives).
      const clean = { fa: undefined, iconify: undefined, svg: undefined, icon: undefined, ...patch };
      if (DEFAULT_CATEGORIES.some((c) => c.id === id)) d.categoryOverrides = { ...(d.categoryOverrides || {}), [id]: { ...(d.categoryOverrides?.[id] || {}), ...clean } };
      else d.customCategories = d.customCategories.map((c) => (c.id === id ? { ...c, ...clean } : c));
      if (patch.name && patch.name !== before.name) {
        d.expenses = d.expenses.map((e) => (e.category === before.name ? { ...e, category: patch.name } : e));
        (d.autopays || []).forEach((a) => { if (a.category === before.name) a.category = patch.name; });
      }
      return d;
    }),
    /** Delete a category; its expenses move to "Other". Returns nothing — use restoreCategory to undo. */
    deleteCategory: (id) => update((d) => {
      const gone = listCategories(d).find((c) => c.id === id);
      if (!gone || id === 'other') return d;
      const otherName = listCategories(d).find((c) => c.id === 'other')?.name || 'Other';
      if (DEFAULT_CATEGORIES.some((c) => c.id === id)) d.hiddenCategories = [...new Set([...(d.hiddenCategories || []), id])];
      else { d.customCategories = d.customCategories.filter((c) => c.id !== id); markDeleted(d, id); }
      d.expenses = d.expenses.map((e) => (e.category === gone.name ? { ...e, category: otherName, movedFrom: gone.name } : e));
      return d;
    }),
    /** Undo a delete: bring the category back and return its expenses. */
    restoreCategory: (cat) => update((d) => {
      if (DEFAULT_CATEGORIES.some((c) => c.id === cat.id)) d.hiddenCategories = (d.hiddenCategories || []).filter((x) => x !== cat.id);
      else if (!d.customCategories.some((c) => c.id === cat.id)) { unmarkDeleted(d, cat.id); d.customCategories.push(cat); }
      d.expenses = d.expenses.map((e) => {
        if (e.movedFrom !== cat.name) return e;
        const { movedFrom, ...rest } = e; // eslint-disable-line no-unused-vars
        return { ...rest, category: cat.name };
      });
      return d;
    }),
  }), [update]);

  const value = useMemo(() => ({
    ready,
    data,
    month,
    setMonth,
    settings: settingsFor(month),
    /** Money actually saved in a month (finished days only; the savings goal is a target, not saved money). */
    savedIn: (monthKey) => savedInMonth(settingsFor(monthKey), data.expenses, monthKey, todayKey()),
    /** Total saved till date: every month with a budget, up to yesterday. */
    totalSaved: Object.keys(data.months).filter((k) => k <= toMonthKey()).reduce((s, k) => s + savedInMonth(settingsFor(k), data.expenses, k, todayKey()), 0),
    /** True when an income/budget was allocated for the month being viewed. */
    hasBudget: Number(settingsFor(month)?.income) > 0,
    settingsFor,
    previousSettingsFor,
    autopays: data.autopays || [],
    autopaysFor,
    /** Autopays shown on the list for the viewed month (ended ones are gone). */
    monthAutopays: liveAutopaysFor(month),
    /** A–Z by name, with "Other" always last. */
    categories: listCategories(data),
    paymentMethods: listPaymentMethods(data),
    defaultPaymentMethod: data.defaultPaymentMethod || 'UPI',
    monthExpenses: data.expenses.filter((e) => e.date?.startsWith(month)),
    ...actions,
  }), [ready, data, month, settingsFor, previousSettingsFor, autopaysFor, liveAutopaysFor, actions]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => useContext(DataContext);
