import Icon from '../common/Icon';
import { baseDailyBudget, sumAutopays, budgetIncome } from '../../utils/budget';
import { monthLabel } from '../../utils/date';
import { formatINR } from '../../utils/format';

/** Full-width card for past/future months: shows the allocated budget, or ₹0 when none was set. */
export default function MonthBudgetCard({ monthKey, settings, hasBudget, spent, onEdit }) {
  const income = hasBudget ? budgetIncome(settings) : 0;
  const autopays = hasBudget ? sumAutopays(settings.autopays, monthKey) : 0;
  const savings = hasBudget ? Number(settings.savingsGoal || 0) : 0;
  const spendable = Math.max(income - autopays, 0); // savings goal is a target, not subtracted
  const daily = hasBudget ? baseDailyBudget(settings, monthKey) : 0;

  return (
    <section className={`hero hero-wide ${hasBudget ? 'status-plan' : 'status-none'}`} aria-label={`${monthLabel(monthKey)} budget`}>
      <div className="hero-top">
        <span className="hero-label">{monthLabel(monthKey)} budget</span>
        <div className="hero-actions">
          <span className="status-chip">
            <Icon name={hasBudget ? 'check' : 'info'} size={13} stroke={2.5} /> {hasBudget ? 'Allocated' : 'Not allocated'}
          </span>
          {hasBudget && (
            <button className="hero-edit icon-only" onClick={onEdit} title="Edit budget" aria-label="Edit budget"><Icon name="edit" size={16} /></button>
          )}
        </div>
      </div>

      <div className="hero-grid">
        <div className="hero-main">
          <div className="hero-amount num">{formatINR(spendable)}</div>
          <div className="hero-caption">{hasBudget ? 'spendable this month' : 'No budget allocated for this month'}</div>
          {!hasBudget && <button className="hero-cta" onClick={onEdit}><Icon name="plus" size={16} /> Set budget</button>}
        </div>
        <div className="hero-meta four">
          <div><small>Income</small><strong className="num">{formatINR(income)}</strong></div>
          <div><small>Autopays</small><strong className="num">{formatINR(autopays)}</strong></div>
          <div><small>Savings target</small><strong className="num">{formatINR(savings)}</strong></div>
          <div><small>Daily budget</small><strong className="num">{formatINR(daily)}</strong></div>
        </div>
        <div className="hero-side">
          <small>Spent</small>
          <strong className="num">{formatINR(spent)}</strong>
        </div>
      </div>
    </section>
  );
}
