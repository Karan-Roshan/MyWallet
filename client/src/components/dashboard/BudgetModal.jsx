import { useState } from 'react';
import Modal from '../common/Modal';
import Icon from '../common/Icon';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { baseDailyBudget, sumAutopays, roundBudget, roundingSaved } from '../../utils/budget';
import { monthLabel, daysInMonth } from '../../utils/date';
import { formatINR } from '../../utils/format';

/** "Base / day ₹33,333.33 → ₹33,000 · ₹10,000 this month goes to your savings" */
export function RoundingNote({ amount, monthKey, autopays = [] }) {
  const settings = { income: Number(amount) || 0, autopays };
  const n = daysInMonth(monthKey);
  const raw = Math.max(0, (settings.income - sumAutopays(autopays, monthKey)) / n);
  const used = roundBudget(raw);
  const extra = roundingSaved(settings, monthKey);
  const exact = raw.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  return (
    <div className="rounding-note">
      <span>Base / day <span className="muted">₹{exact} →</span> <strong className="num">{formatINR(used)}</strong></span>
      {Math.round(extra) > 0 ? <span className="pos">+{formatINR(extra)} this month goes to your savings</span> : <span className="muted">already a round amount</span>}
    </div>
  );
}

/** Allocate (or change) the budget for one month. */
export default function BudgetModal({ monthKey, onClose }) {
  const { settingsFor, autopaysFor, saveMonthSettings } = useData();
  const toast = useToast();
  const current = settingsFor(monthKey);
  const autopays = autopaysFor(monthKey);

  const [income, setIncome] = useState(current?.income || '');
  const [savingsGoal, setSavingsGoal] = useState(current?.savingsGoal || '');
  const daily = baseDailyBudget({ income, savingsGoal, autopays }, monthKey);

  const save = (e) => {
    e.preventDefault();
    if (!(Number(income) > 0)) return;
    const patch = { income: Number(income), savingsGoal: Number(savingsGoal) || 0 };
    saveMonthSettings(monthKey, patch);
    toast(`Budget set for ${monthLabel(monthKey)}`);
    onClose();
  };

  return (
    <Modal title={`${current?.income ? 'Edit' : 'Set'} budget · ${monthLabel(monthKey)}`} onClose={onClose}>
      <form className="form" onSubmit={save}>
        <label className="field">
          <span className="field-label">Monthly income / budget</span>
          <div className="money-input big"><span>₹</span>
            <input type="number" min="1" required autoFocus value={income} onChange={(e) => setIncome(e.target.value)} placeholder="1,00,000" />
          </div>
        </label>
        {Number(income) > 0 && <RoundingNote amount={income} monthKey={monthKey} autopays={autopays} />}
        <label className="field">
          <span className="field-label">Savings goal (target)</span>
          <div className="money-input"><span>₹</span>
            <input type="number" min="0" value={savingsGoal} onChange={(e) => setSavingsGoal(e.target.value)} placeholder="20,000" />
          </div>
          <span className="field-hint">A target to reach from what you don’t spend each day. It isn’t taken out of your monthly budget.</span>
        </label>


        <div className="highlight">
          <div>
            <span className="small">Daily budget</span>
            <div className="field-hint">after {formatINR(sumAutopays(autopays, monthKey))} autopays</div>
          </div>
          <strong className="num">{formatINR(daily)}</strong>
        </div>

        <div className="row">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!(Number(income) > 0)}><Icon name="check" size={16} /> Save budget</button>
        </div>
      </form>
    </Modal>
  );
}
