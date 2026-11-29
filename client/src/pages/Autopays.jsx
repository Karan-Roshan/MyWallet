import { useState } from 'react';
import { faArrowsRotate } from '@fortawesome/free-solid-svg-icons';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import AutopayEditor from '../components/setup/AutopayEditor';
import { AutopayIconTile } from '../components/common/AutopayIcon';
import MonthSwitcher from '../components/common/MonthSwitcher';
import StatTile from '../components/common/StatTile';
import EmptyState from '../components/common/EmptyState';
import Icon from '../components/common/Icon';
import KebabMenu from '../components/common/KebabMenu';
import Modal from '../components/common/Modal';
import { baseDailyBudget, dayBudget } from '../utils/budget';
import { activeUntil, chargeDateInMonth, chargedInMonth, cycleFor } from '../utils/autopays';
import { toMonthKey, todayKey, dayLabel } from '../utils/date';
import { formatINR } from '../utils/format';

const shortDate = (key) => new Date(`${key}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

/** Status of an autopay in the month being viewed. */
function statusOf(chargeOn, today) {
  if (!chargeOn) return { label: 'No charge', tone: 'later' };
  if (chargeOn < today) return { label: 'Paid', tone: 'paid' };
  if (chargeOn === today) return { label: 'Due today', tone: 'due' };
  const days = Math.round((new Date(`${chargeOn}T00:00:00`) - new Date(`${today}T00:00:00`)) / 86400000);
  if (days === 1) return { label: 'Tomorrow', tone: 'due' };
  return { label: `In ${days} days`, tone: 'later' };
}

export default function Autopays() {
  const { month, settings, monthAutopays, addAutopay, stopAutopay, restoreAutopay } = useData();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const isCurrent = month === toMonthKey();
  const today = todayKey();

  const rows = monthAutopays
    .map((a) => {
      const chargeOn = chargeDateInMonth(a, month);
      // The cycle to describe: the one running today (current month) or at the start of the month.
      const ref = isCurrent && today >= a.startDate ? today : (a.startDate > `${month}-01` ? a.startDate : `${month}-01`);
      const cycle = cycleFor(a, ref);
      const until = activeUntil(a);
      return { ...a, chargeOn, cycle, until, status: statusOf(chargeOn, today) };
    })
    .sort((a, b) => (a.chargeOn || a.until || '').localeCompare(b.chargeOn || b.until || ''));

  const total = chargedInMonth(monthAutopays, month);
  const paid = rows.filter((r) => r.status.tone === 'paid').reduce((s, r) => s + Number(r.amount), 0);
  const next = rows.find((r) => r.chargeOn && r.chargeOn >= today);

  const onAdd = (list) => {
    const added = list[list.length - 1];
    if (!added) return;
    addAutopay(added);
    setAdding(false);
    const c = cycleFor(added, added.startDate);
    toast(`${added.name} added · ${formatINR(added.amount / c.length)}/day from ${shortDate(c.start)} to ${shortDate(c.end)}${added.endDate ? '' : ', every month'}`, { duration: 6000 });
  };

  const onDelete = (a) => {
    const { chargeOn, cycle, until, status, ...snapshot } = a; // eslint-disable-line no-unused-vars
    stopAutopay(a.id);
    if (a.startDate > today) {
      toast(`Deleted ${a.name}`, { action: { label: 'Undo', onClick: () => restoreAutopay(snapshot) } });
    } else {
      const ends = cycleFor(a, today).end;
      toast(`${a.name} stopped · still counts until ${shortDate(ends)} (end of its cycle)`, { action: { label: 'Undo', onClick: () => restoreAutopay(snapshot) }, duration: 6000 });
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Autopays</h1>
        <MonthSwitcher />
      </div>

      <div className="stats-grid">
        <StatTile icon="repeat" label="Total this month" value={formatINR(total)} sub={`${rows.filter((r) => r.chargeOn).length} charge${rows.filter((r) => r.chargeOn).length === 1 ? '' : 's'}`} tone="var(--purple)" />
        <StatTile icon="check" label="Already paid" value={formatINR(paid)} sub={<><strong className="num">{formatINR(total - paid)}</strong> still to go</>} tone="var(--green)" />
        <StatTile
          icon="calendar"
          label="Next due"
          value={next ? next.name : '—'}
          sub={next ? `${formatINR(next.amount)} · ${next.status.label.toLowerCase()}` : 'Nothing left this month'}
          tone="var(--orange)"
        />
        <StatTile
          icon="target"
          label={isCurrent ? 'Daily budget today' : 'Daily budget'}
          value={formatINR(isCurrent ? dayBudget(settings, today) : baseDailyBudget(settings, month))}
          sub="after autopays"
          tone="var(--blue)"
        />
      </div>

      <section className="card">
        <div className="card-head">
          <span className="card-title"><span className="icon-badge"><Icon name="records" size={16} /></span>Your Autopays</span>
          {total > 0 && <span className="card-sub"><strong className="num ap-total">{formatINR(total)}</strong> / month</span>}
        </div>
        {rows.length ? (
          <ul className="autopay-rows">
            {rows.map((a) => {
              const badgeKey = a.chargeOn || a.cycle?.start || a.startDate;
              const stopped = Boolean(a.deletedOn);
              return (
                <li key={a.id} className={`${a.status.tone === 'paid' ? 'is-paid' : ''}${stopped ? ' is-stopped' : ''}`}>
                  <span className="date-badge">
                    <small>{new Date(`${badgeKey}T00:00:00`).toLocaleDateString('en-IN', { month: 'short' })}</small>
                    <strong>{Number(badgeKey.slice(8))}</strong>
                  </span>
                  <AutopayIconTile autopay={a} />
                  <div className="ap-info">
                    <strong>{a.name}</strong>
                    <small>{a.category} · Monthly</small>
                  </div>
                  <div className="ap-perday">
                    {a.cycle && (
                      <span className="perday-pill" title={`This cycle: ${dayLabel(a.cycle.start)} – ${dayLabel(a.cycle.end)} (${a.cycle.length} days)`}>
                        {shortDate(a.cycle.start)} – {shortDate(a.cycle.end)} · <strong className="num">{formatINR(Number(a.amount) / a.cycle.length)}/day</strong>
                      </span>
                    )}
                    {stopped ? (
                      <span className="perday-pill end-stopped" title="Deleted: it finishes its current cycle, then disappears">
                        <Icon name="x" size={12} stroke={2.5} /> Stopped · until <strong className="num">{shortDate(a.until)}</strong>
                      </span>
                    ) : a.until ? (
                      <span className="perday-pill end-date" title="Last cycle ends on this day">
                        <Icon name="calendar" size={12} /> Ends <strong className="num">{shortDate(a.until)}</strong>
                      </span>
                    ) : (
                      <span className="perday-pill end-none" title="Repeats every month until you delete it">
                        <Icon name="repeat" size={12} /> No end date
                      </span>
                    )}
                  </div>
                  <span className={`pill pill-${a.status.tone} ap-status`}>{a.status.label}</span>
                  <span className="amount num ap-amount">{formatINR(a.amount)}</span>
                  <KebabMenu
                    plain
                    label={`Options for ${a.name}`}
                    items={[stopped
                      ? { label: 'Resume', icon: 'repeat', title: 'Undo delete', onClick: () => restoreAutopay((({ chargeOn, cycle, until, status, deletedOn, ...rest }) => rest)(a)) }
                      : { label: 'Delete', icon: 'trash', danger: true, onClick: () => onDelete(a) }]}
                  />
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState icon={faArrowsRotate} title="No autopays this month">Add rent, EMIs, subscriptions or SIPs so your daily budget only counts money you can really spend.</EmptyState>
        )}
      </section>

      <button type="button" className="pay-add add-row" onClick={() => setAdding(true)}>
        <span className="pay-add-icon"><Icon name="plus" size={22} /></span>
        <span>
          <strong>Add an Autopay</strong>
          <small>Rent, EMI, subscriptions, SIPs or bills</small>
        </span>
      </button>

      {adding && (
        <Modal title="Add an Autopay" onClose={() => setAdding(false)}>
          <AutopayEditor autopays={[]} onChange={onAdd} showList={false} />
        </Modal>
      )}
    </div>
  );
}
