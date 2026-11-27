import { useState } from 'react';
import CategoryIcon from '../common/CategoryIcon';
import { useData } from '../../context/DataContext';
import PaymentIcon from '../common/PaymentIcon';
import { todayKey, nowTime, timeOfExpense } from '../../utils/date';

/** Shared add/edit form for an expense or income entry. */
export default function ExpenseForm({ initial, onSubmit, submitLabel = 'Save' }) {
  const { categories, paymentMethods, defaultPaymentMethod } = useData();
  const [form, setForm] = useState({
    type: 'expense', amount: '', category: 'Food & Drink', merchant: '', payment_mode: defaultPaymentMethod, date: todayKey(), note: '',
    ...initial,
    ...(initial?.paid != null && { amount: initial.paid }),
    time: initial?.id ? timeOfExpense(initial) : nowTime(),
  });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setType = (type) => setForm((f) => ({ ...f, type, category: type === 'income' ? 'Income' : f.category === 'Income' ? 'Food & Drink' : f.category }));

  const submit = (e) => {
    e.preventDefault();
    if (!(Number(form.amount) > 0)) return;
    onSubmit({ ...form, amount: Number(form.amount) });
  };

  return (
    <form className="form" onSubmit={submit}>
      <div className="segmented">
        <button type="button" className={form.type === 'expense' ? 'active' : ''} onClick={() => setType('expense')}>Expense</button>
        <button type="button" className={form.type === 'income' ? 'active' : ''} onClick={() => setType('income')}>Income</button>
      </div>

      <div className="money-input big">
        <span>₹</span>
        <input type="number" inputMode="decimal" min="1" step="any" required autoFocus placeholder="0" aria-label="Amount" value={form.amount} onChange={set('amount')} />
      </div>

      <label className="field">
        <span className="field-label">{form.type === 'income' ? 'Source' : 'What for'}</span>
        <input placeholder={form.type === 'income' ? 'Salary, refund…' : 'Coffee, Blinkit, Uber…'} value={form.merchant} onChange={set('merchant')} />
      </label>

      {form.type === 'expense' && (
        <div className="field">
          <span className="field-label">Category</span>
          <div className="chips">
            {categories.map((c) => (
              <button type="button" key={c.id} className={`chip${form.category === c.name ? ' active' : ''}`} onClick={() => setForm((f) => ({ ...f, category: c.name }))}>
                <CategoryIcon category={c} />{c.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="field">
        <span className="field-label">Paid by</span>
        <div className="chips">
          {paymentMethods.map((m) => (
            <button type="button" key={m.id} className={`chip${form.payment_mode === m.name ? ' active' : ''}`} onClick={() => setForm((f) => ({ ...f, payment_mode: m.name }))}>
              <PaymentIcon type={m.type} />{m.name}
            </button>
          ))}
        </div>
      </div>

      <div className="row">
        <label className="field"><span className="field-label">Date</span><input type="date" required value={form.date} onChange={set('date')} /></label>
        <label className="field"><span className="field-label">Time</span><input type="time" required value={form.time} onChange={set('time')} /></label>
      </div>
      <label className="field"><span className="field-label">Note</span><input value={form.note} onChange={set('note')} placeholder="Optional" /></label>

      <button className="btn btn-primary btn-lg btn-block" type="submit">{submitLabel}</button>
    </form>
  );
}
