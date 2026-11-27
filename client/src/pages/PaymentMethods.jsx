import { useState } from 'react';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import MonthSwitcher from '../components/common/MonthSwitcher';
import StatTile from '../components/common/StatTile';
import PaymentIcon from '../components/common/PaymentIcon';
import Icon from '../components/common/Icon';
import AddPaymentMethodModal from '../components/payments/AddPaymentMethodModal';
import KebabMenu from '../components/common/KebabMenu';
import { formatINR } from '../utils/format';


export default function PaymentMethods() {
  const { monthExpenses, paymentMethods, defaultPaymentMethod, deletePaymentMethod, restorePaymentMethod, setDefaultPaymentMethod } = useData();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [editingMethod, setEditingMethod] = useState(null);

  const spends = monthExpenses.filter((e) => e.type !== 'income');
  const total = spends.reduce((s, e) => s + e.amount, 0);
  const statsFor = (m) => {
    const list = spends.filter((e) => e.payment_mode === m.name);
    return { amount: list.reduce((s, e) => s + e.amount, 0), count: list.length };
  };
  const withStats = paymentMethods.map((m) => ({ ...m, ...statsFor(m) }));
  const top = [...withStats].sort((a, b) => b.amount - a.amount)[0];
  const hasTop = top && top.amount > 0;

  const remove = (m) => {
    if (paymentMethods.length <= 1) { toast('Keep at least one payment method', { tone: 'error' }); return; }
    const wasDefault = m.name === defaultPaymentMethod;
    deletePaymentMethod(m.id);
    toast(`Deleted ${m.name}`, { action: { label: 'Undo', onClick: () => restorePaymentMethod(m, wasDefault) } });
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Payment Methods</h1>
        <MonthSwitcher />
      </div>

      <div className="stats-grid two">
        <StatTile icon="wallet" label="Spent this month" value={formatINR(total)} sub={`${spends.length} expense${spends.length === 1 ? '' : 's'}`} tone="var(--orange)" />
        <StatTile icon="trend" label="Most used" value={hasTop ? top.name : '—'} sub={hasTop ? `${formatINR(top.amount)} · ${top.count} payment${top.count === 1 ? '' : 's'}` : 'No spending yet'} tone="var(--accent)" />
      </div>

      <section className="card">
          <div className="card-head">
            <span className="card-title"><span className="icon-badge"><Icon name="card" size={16} /></span>Your Payment Methods</span>
            <span className="card-sub">{paymentMethods.length} methods</span>
          </div>
          <div className="pay-list">
            {withStats.map((m) => {
              const share = total ? (m.amount / total) * 100 : 0;
              const isDefault = m.name === defaultPaymentMethod;
              return (
                <article key={m.id} className="pay-card pay-row" style={{ '--c': m.color }}>
                  <span className="pay-icon"><PaymentIcon type={m.type} /></span>
                  <div className="pay-info">
                    <div className="pay-name">
                      <strong>{m.name}</strong>
                      {m.type !== m.name && <small>{m.type}</small>}
                    </div>
                    <div className="pay-bar"><i style={{ width: `${share}%` }} /></div>
                    <span className="pay-meta">{m.count} payment{m.count === 1 ? '' : 's'} · {share.toFixed(0)}%</span>
                  </div>
                  <span className="pay-amount num">{formatINR(m.amount)}</span>
                  <div className="pay-tools">
                    {isDefault ? (
                      <span className="pay-badge"><Icon name="star" size={12} /> Default</span>
                    ) : (
                      <button className="pay-badge ghost" onClick={() => { setDefaultPaymentMethod(m.name); toast(`${m.name} is now your default`); }}>
                        Set default
                      </button>
                    )}
                    <KebabMenu
                      label={`Options for ${m.name}`}
                      items={[
                        { label: 'Edit', icon: 'edit', onClick: () => setEditingMethod(m) },
                        { label: 'Delete', icon: 'trash', danger: true, onClick: () => remove(m) },
                      ]}
                    />
                  </div>
                </article>
              );
            })}
            <button type="button" className="pay-add" onClick={() => setAdding(true)}>
              <span className="pay-add-icon"><Icon name="plus" size={22} /></span>
              <span>
                <strong>Add Payment Method</strong>
                <small>UPI ID, card, wallet or bank account</small>
              </span>
            </button>
          </div>
        </section>

      {adding && <AddPaymentMethodModal onClose={() => setAdding(false)} />}
      {editingMethod && <AddPaymentMethodModal method={editingMethod} onClose={() => setEditingMethod(null)} />}
    </div>
  );
}
