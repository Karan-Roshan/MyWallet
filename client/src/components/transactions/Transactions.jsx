import { faBook } from '@fortawesome/free-solid-svg-icons';
import { useState } from 'react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import ExpenseList from '../dashboard/ExpenseList';
import ManualEntryModal from '../expense/ManualEntryModal';
import EmptyState from '../common/EmptyState';
import Icon from '../common/Icon';
import { dayLabel, todayKey, addDays, monthLabel, byTimeDesc } from '../../utils/date';
import { formatINR } from '../../utils/format';

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

/** All of the month's transactions, grouped by day, with export, edit and delete. */
export default function Transactions() {
  const { month, monthExpenses, deleteExpense, restoreExpense } = useData();
  const toast = useToast();
  const [editing, setEditing] = useState(null); // {} = add, expense = edit
  const today = todayKey();

  const byDay = monthExpenses.reduce((acc, e) => { (acc[e.date] ||= []).push(e); return acc; }, {});
  const days = Object.keys(byDay).sort().reverse();
  const label = (d) => (d === today ? 'Today' : d === addDays(today, -1) ? 'Yesterday' : dayLabel(d));

  const onDelete = (e) => {
    deleteExpense(e.id);
    toast(`Deleted ${e.merchant || e.category}`, { action: { label: 'Undo', onClick: () => restoreExpense(e) } });
  };

  const exportCsv = () => {
    const header = ['Date', 'Type', 'Merchant', 'Category', 'Payment mode', 'Amount', 'Note'];
    const rows = [...monthExpenses].sort((a, b) => a.date.localeCompare(b.date))
      .map((e) => [e.date, e.type, e.merchant, e.category, e.payment_mode, e.amount, e.note].map(csvCell).join(','));
    const blob = new Blob([[header.map(csvCell).join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `mywallet-${month}.csv` });
    a.click();
    URL.revokeObjectURL(a.href);
    toast('CSV downloaded');
  };

  return (
    <section className="card tx-card">
      <div className="card-head tx-head">
        <span className="card-title"><span className="icon-badge"><Icon name="records" size={16} /></span>Transactions</span>
        <div className="page-actions">
          <button className="btn btn-secondary btn-sm" onClick={exportCsv} disabled={!monthExpenses.length}><Icon name="download" size={16} /> Export</button>
          <button className="btn btn-primary btn-sm tx-add" onClick={() => setEditing({})}><Icon name="plus" size={16} /> Add entry</button>
        </div>
      </div>


      {!days.length && (
        <EmptyState icon={faBook} title={`No transactions in ${monthLabel(month)}`}>Tap Speak or Add to record your first expense.</EmptyState>
      )}

      <div className="tx-days">
        {days.map((d) => {
          const total = byDay[d].filter((e) => e.type !== 'income').reduce((s, e) => s + e.amount, 0);
          return (
            <div key={d} className="tx-day">
              <div className="tx-day-head">
                <span className="day-label">{label(d)}</span>
                <span className="day-total num">−{formatINR(total)}</span>
              </div>
              <ExpenseList items={[...byDay[d]].sort(byTimeDesc)} onEdit={setEditing} onDelete={onDelete} />
            </div>
          );
        })}
      </div>

      {editing && <ManualEntryModal expense={editing.id ? editing : undefined} onClose={() => setEditing(null)} />}
    </section>
  );
}
