import { useEffect, useMemo, useRef, useState } from 'react';
import { useData } from '../context/DataContext';
import MonthSwitcher from '../components/common/MonthSwitcher';
import StatTile from '../components/common/StatTile';
import Icon from '../components/common/Icon';
import EmptyState from '../components/common/EmptyState';
import ExpenseList from '../components/dashboard/ExpenseList';
import BudgetModal from '../components/dashboard/BudgetModal';
import { dayBudget, sumAutopays, spentOn, budgetIncome } from '../utils/budget';
import { chargeDateInMonth } from '../utils/autopays';
import { daysInMonth, monthLabel, toMonthKey, todayKey, dayLabel, byTimeDesc } from '../utils/date';
import { formatINR, formatINRShort } from '../utils/format';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const pad = (n) => String(n).padStart(2, '0');

/**
 * Both full and short amounts; CSS shows the short one on small screens.
 * Negative values always get a clear minus sign: −₹1,288 / −₹1.3k.
 */
const Amount = ({ value }) => {
  const neg = value < 0;
  const abs = Math.abs(value);
  return (
    <>
      <span className="amt-full">{neg && '−'}{formatINR(abs)}</span>
      <span className="amt-short">{neg && '−'}{formatINRShort(abs)}</span>
    </>
  );
};

export default function Calendar() {
  const { month, settings, hasBudget, monthExpenses, autopaysFor } = useData();
  const monthAutopays = autopaysFor(month);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const today = todayKey();
  const nDays = daysInMonth(month);
  // Day number, or null when nothing is selected. Defaults to today in the current month.
  const todayIn = (m) => (m === toMonthKey() ? Number(todayKey().slice(8)) : null);
  const [selected, setSelected] = useState(() => todayIn(month));
  const gridRef = useRef(null);
  const panelRef = useRef(null);

  // When the month changes, select today (current month) or the 1st.
  useEffect(() => { setSelected(todayIn(month)); }, [month]); // eslint-disable-line react-hooks/exhaustive-deps

  // Clicking anywhere outside the calendar grid or the day panel (or pressing Esc) unselects the day.
  useEffect(() => {
    if (selected == null) return undefined;
    const onDown = (e) => {
      if (gridRef.current?.contains(e.target) || panelRef.current?.contains(e.target)) return;
      setSelected(null);
    };
    const onKey = (e) => { if (e.key === 'Escape') setSelected(null); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [selected]);

  const income = hasBudget ? budgetIncome(settings) : 0;
  const autopayTotal = hasBudget ? sumAutopays(settings.autopays, month) : 0;
  const spendable = Math.max(income - autopayTotal, 0); // savings goal is a target, not subtracted
  // Budget can differ by day (an autopay added mid-month lowers the days from then on).
  const spends = useMemo(() => monthExpenses.filter((e) => e.type !== 'income'), [monthExpenses]);
  const monthSpent = spends.reduce((s, e) => s + e.amount, 0);
  const firstWeekday = new Date(`${month}-01T00:00:00`).getDay();

  const days = useMemo(() => Array.from({ length: nDays }, (_, i) => {
    const d = i + 1;
    const key = `${month}-${pad(d)}`;
    const spent = spentOn(spends, key);
    const budget = hasBudget ? dayBudget(settings, key) : 0;
    const autopays = monthAutopays.filter((a) => chargeDateInMonth(a, month) === key);
    let status = 'none';
    if (spent > 0) status = hasBudget && spent > budget ? 'over' : 'under';
    return { d, key, spent, budget, autopays, status, isToday: key === today, isFuture: key > today };
  }), [month, nDays, spends, settings, hasBudget, today, monthAutopays]);

  // Headline per-day figure: today's in the current month, otherwise day 1's.
  const headline = days[month === toMonthKey() ? Number(today.slice(8)) - 1 : 0];
  const perDay = headline?.budget || 0;
  const budgetChanges = days.some((d) => Math.round(d.budget) !== Math.round(days[0].budget));

  const sel = selected != null ? days[Math.min(selected, nDays) - 1] : null;
  const selExpenses = sel ? monthExpenses.filter((e) => e.date === sel.key).sort(byTimeDesc) : [];
  const selLeft = sel ? sel.budget - sel.spent : 0;
  const overDays = days.filter((d) => d.status === 'over').length;

  // Phones/tablets: the calendar scrolls sideways, so start with today's (or the picked) day in view.
  const scrollRef = useRef(null);
  useEffect(() => {
    const box = scrollRef.current;
    if (!box || box.scrollWidth <= box.clientWidth) return;
    const cell = box.querySelector('.cal-cell.is-selected') || box.querySelector('.cal-cell.is-today');
    box.scrollLeft = cell ? cell.offsetLeft - (box.clientWidth - cell.offsetWidth) / 2 : 0;
  }, [month]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="page">
      <div className="page-header">
        <h1>Calendar</h1>
        <MonthSwitcher />
      </div>

      {!hasBudget && (
        <div className="callout cal-callout">
          <Icon name="info" />
          <div className="grow">
            <strong>No budget allocated for {monthLabel(month)}</strong>
            <div className="small muted">Every day shows ₹0 until you set this month’s budget.</div>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setBudgetOpen(true)}><Icon name="plus" size={16} /> Set budget</button>
        </div>
      )}

      <div className="stats-grid">
        <StatTile icon="calendar" label="Days in month" value={`${nDays} days`} sub={monthLabel(month)} tone="var(--blue)" />
        <StatTile icon="wallet" label="Spendable this month" value={formatINR(spendable)} sub={hasBudget ? null : 'Not allocated'} tone="var(--purple)" />
        <StatTile icon="target" label={month === toMonthKey() ? 'Budget today' : 'Budget per day'} value={formatINR(perDay)} sub={budgetChanges ? 'changes during the month' : null} tone="var(--green)" />
        <StatTile icon="flame" label="Spent this month" value={formatINR(monthSpent)} sub={hasBudget ? `${overDays} day${overDays === 1 ? '' : 's'} over budget` : `${spends.length} expenses`} tone="var(--orange)" />
      </div>

      <section className="card cal-card">
        <div className="cal-scroll" ref={scrollRef}>
        <div className="cal-grid" ref={gridRef} role="grid" aria-label={`${monthLabel(month)} calendar`}>
          {WEEKDAYS.map((w, i) => <div key={w} className={`cal-wd${i === 0 || i === 6 ? ' weekend' : ''}`} role="columnheader">{w}</div>)}
          {Array.from({ length: firstWeekday }, (_, i) => <div key={`b${i}`} className="cal-blank" aria-hidden="true" />)}
          {days.map((day) => (
            <button
              key={day.key}
              type="button"
              role="gridcell"
              className={`cal-cell st-${day.status}${day.isToday ? ' is-today' : ''}${day.isFuture ? ' is-future' : ''}${selected === day.d ? ' is-selected' : ''}`}
              onClick={() => setSelected((cur) => (cur === day.d ? null : day.d))}
              aria-label={`${dayLabel(day.key)}: budget ${formatINR(day.budget)}, rest ${formatINR(day.budget - day.spent)}, spend ${formatINR(day.spent)}`}
              aria-pressed={selected === day.d}
            >
              <span className="cal-top">
                <span className="cal-date">{day.d}</span>
                {day.autopays.length > 0 && <span className="cal-autopay" title={day.autopays.map((a) => `${a.name} ${formatINR(a.amount)}`).join(', ')}><Icon name="repeat" size={11} /></span>}
              </span>
              <span className="cal-lines">
                <span className="cal-line budget"><em>Budget:</em> <Amount value={day.budget} /></span>
                <span className={`cal-line rest${day.budget - day.spent < 0 ? ' neg' : ''}`}>
                  <em>Rest:</em> <Amount value={day.budget - day.spent} />
                </span>
                <span className="cal-line spend"><em>Spend:</em> <Amount value={day.spent} /></span>
              </span>
            </button>
          ))}
        </div>
        </div>
        <div className="cal-legend2">
          <span><i className="lg-budget" />Budget (allocated)</span>
          <span><i className="lg-rest" />Rest (left)</span>
          <span><i className="lg-spend" />Spend (that day)</span>
          <span><i className="lg-under" />Within budget</span>
          <span><i className="lg-over" />Over budget</span>
          <span><Icon name="repeat" size={12} /> Autopay day</span>
        </div>
      </section>

      {sel ? (
        <section className="card" ref={panelRef}>
          <div className="card-head">
            <span className="card-title"><span className="icon-badge"><Icon name="calendar" size={16} /></span>{dayLabel(sel.key)}{sel.isToday ? ' · Today' : ''}</span>
          </div>
          <div className="day-summary">
            <div className="ds-budget"><small>Budget</small><strong className="num">{formatINR(sel.budget)}</strong></div>
            <div className="ds-spend"><small>Spent</small><strong className="num">{formatINR(sel.spent)}</strong></div>
            <div className={selLeft < 0 ? 'ds-spend' : 'ds-rest'}>
              <small>Left</small>
              <strong className="num">{selLeft < 0 && '−'}{formatINR(Math.abs(selLeft))}</strong>
            </div>
          </div>
          {sel.autopays.length > 0 && (
            <div className="day-autopays">
              {sel.autopays.map((a) => <span key={a.id} className="pill pill-later"><Icon name="repeat" size={12} />&nbsp;{a.name} · {formatINR(a.amount)}</span>)}
            </div>
          )}
          {selExpenses.length ? <ExpenseList items={selExpenses} /> : <EmptyState icon="🗓️" title="No expenses on this day" />}
        </section>
      ) : (
        <section className="card day-hint">
          <span className="icon-badge"><Icon name="calendar" size={18} /></span>
          <div>
            <strong>Tap any day</strong>
            <p className="muted small">See its budget, what’s left, what you spent and the expenses for that day.</p>
          </div>
        </section>
      )}

      {budgetOpen && <BudgetModal monthKey={month} onClose={() => setBudgetOpen(false)} />}
    </div>
  );
}
