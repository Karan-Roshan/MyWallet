import { useEffect, useState } from 'react';
import ProgressRing from './ProgressRing';
import Icon from '../common/Icon';
import { formatINR } from '../../utils/format';

/**
 * Full-width hero: today's money left = Base / day − spent today (no carry-forward).
 * Colour follows the status (green / yellow / red, indigo when no budget).
 */
const monthShort = (key) => new Date(`${key}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short' });

/** "Saved till date: 1–26 Nov ₹45,833 + earlier months ₹12,000 (each day's leftover is added when the day ends)" */
function savingsBreakdown({ thisMonth, earlier, finishedDays, monthKey }) {
  const days = finishedDays > 0 ? `1${finishedDays > 1 ? `–${finishedDays}` : ''} ${monthShort(monthKey)}` : `this month so far`;
  const prev = Math.round(earlier) !== 0 ? ` + earlier months ${formatINR(earlier)}` : '';
  return `Saved till date: ${days} ${formatINR(thisMonth)}${prev} (each day's leftover is added when the day ends)`;
}

export default function TodayCard({ base, spent, left, status, monthBudget, savings, hasBudget, onEdit }) {
  const [showSavings, setShowSavings] = useState(false); // hidden until the user taps it
  // Shown savings hide again by themselves after 5 seconds.
  useEffect(() => {
    if (!showSavings) return undefined;
    const id = setTimeout(() => setShowSavings(false), 5000);
    return () => clearTimeout(id);
  }, [showSavings]);
  const st = hasBudget ? status : 'none';
  const ratio = hasBudget && base > 0 ? spent / base : 0;
  return (
    <section className={`hero hero-wide status-${st}`} aria-label="Today's budget">
      <div className="hero-top">
        <span className="hero-label">Today</span>
        <div className="hero-actions">
          {hasBudget && savings && (
            <button
              type="button"
              className={`hero-edit savings-btn${showSavings ? ' open' : ''}`}
              onClick={() => setShowSavings((v) => !v)}
              onMouseLeave={() => setShowSavings(false)}
              onBlur={() => setShowSavings(false)}
              aria-pressed={showSavings}
              aria-label={showSavings ? 'Hide my savings' : 'Show my savings'}
              title={showSavings ? savingsBreakdown(savings) : 'Tap to show'}
            >
              <span className="savings-label"><Icon name="piggy" size={15} className="savings-piggy" /></span>
              <strong className="num savings-amount">{showSavings ? formatINR(savings.total) : '••••••'}</strong>
            </button>
          )}
          {hasBudget && (
            <button className="hero-edit icon-only" onClick={onEdit} aria-label="Edit this month's budget" title="Edit budget">
              <Icon name="edit" size={16} />
            </button>
          )}
        </div>
      </div>

      <div className="hero-grid">
        <div className="hero-main">
          <div className="hero-amount num">{formatINR(hasBudget ? Math.abs(left) : 0)}</div>
          <div className="hero-caption">
            {!hasBudget ? 'No budget allocated for this month' : left >= 0 ? 'left to spend today' : 'over today’s budget'}
          </div>
          {!hasBudget && (
            <button className="hero-cta" onClick={onEdit}><Icon name="plus" size={16} /> Set budget</button>
          )}
        </div>
        <div className="hero-meta">
          <div><small>Total budget</small><strong className="num">{formatINR(monthBudget)}</strong></div>
          <div><small>Base / day</small><strong className="num">{formatINR(hasBudget ? base : 0)}</strong></div>
          <div>
            <small>Spent today</small>
            <strong className="num">{formatINR(spent)}</strong>
          </div>
        </div>
        <ProgressRing ratio={ratio} size={112} stroke={10}>
          <strong className="num">{Math.round(ratio * 100)}%</strong>
          <small>used</small>
        </ProgressRing>
      </div>
    </section>
  );
}
