import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { useData } from '../../context/DataContext';
import { monthLabel, shiftMonth, toMonthKey } from '../../utils/date';

const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString('en-IN', { month: 'short' }));
const pad = (n) => String(n).padStart(2, '0');

const shortLabel = (key) => {
  const [y, m] = key.split('-').map(Number);
  return { mon: MONTHS[m - 1], year: y };
};

/** Full-width month bar:  ‹ Oct 2026   ● November 2026   Dec 2026 ›   [Filter] */
export default function MonthSwitcher() {
  const { month, setMonth } = useData();
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(() => Number(month.slice(0, 4)));
  const wrapRef = useRef(null);

  const current = toMonthKey();
  const isCurrent = month === current;
  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  const p = shortLabel(prev);
  const n = shortLabel(next);

  // Close the picker on outside click or Esc.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!wrapRef.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = () => {
    setYear(Number(month.slice(0, 4)));
    setOpen((o) => !o);
  };

  const pick = (i) => {
    setMonth(`${year}-${pad(i + 1)}`);
    setOpen(false);
  };

  return (
    <div className="month-switcher-wrap" ref={wrapRef}>
      <nav className="month-switcher" aria-label="Choose month">
        <button className="ms-nav" onClick={() => setMonth(prev)} aria-label={`Previous month, ${monthLabel(prev)}`}>
          <Icon name="chevronLeft" size={18} />
          <span>{p.mon}<span className="ms-year"> {p.year}</span></span>
        </button>
        <span className="month-label" aria-live="polite">
          {isCurrent && <span className="dot" />}
          {monthLabel(month)}
        </span>
        <button className="ms-nav next" onClick={() => setMonth(next)} aria-label={`Next month, ${monthLabel(next)}`}>
          <span>{n.mon}<span className="ms-year"> {n.year}</span></span>
          <Icon name="chevronRight" size={18} />
        </button>
        <span className="ms-divider" aria-hidden="true" />
        <button
          className={`ms-filter${open ? ' active' : ''}`}
          onClick={toggle}
          aria-haspopup="dialog"
          aria-expanded={open}
          title="Go to a specific month and year"
        >
          <Icon name="filter" size={16} />
          <span className="ms-filter-text">Filter</span>
        </button>
      </nav>

      {open && (
        <div className="ms-pop" role="dialog" aria-label="Pick a month and year">
          <div className="ms-pop-head">
            <button className="icon-btn sm" onClick={() => setYear((y) => y - 1)} aria-label="Previous year"><Icon name="chevronLeft" size={18} /></button>
            <strong className="num">{year}</strong>
            <button className="icon-btn sm" onClick={() => setYear((y) => y + 1)} aria-label="Next year"><Icon name="chevronRight" size={18} /></button>
          </div>
          <div className="ms-grid">
            {MONTHS.map((label, i) => {
              const key = `${year}-${pad(i + 1)}`;
              return (
                <button
                  key={key}
                  className={`ms-month${key === month ? ' active' : ''}${key === current ? ' is-now' : ''}`}
                  onClick={() => pick(i)}
                  aria-pressed={key === month}
                  aria-label={monthLabel(key)}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <button
            className="ms-pop-hint"
            onClick={() => { setMonth(current); setOpen(false); }}
            disabled={isCurrent}
            title={isCurrent ? 'You are on the current month' : `Go to ${monthLabel(current)}`}
          >
            <span className="dot" /> Current month
            {!isCurrent && <span className="ms-pop-go">{monthLabel(current)} <Icon name="arrowRight" size={14} /></span>}
          </button>
        </div>
      )}
    </div>
  );
}
