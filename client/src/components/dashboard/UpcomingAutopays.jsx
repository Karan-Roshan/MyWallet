import Icon from '../common/Icon';
import { formatINR } from '../../utils/format';
import { chargeDateInMonth } from '../../utils/autopays';
import { todayKey } from '../../utils/date';

/** Autopays still to be charged this month (charged on the first day of each cycle). */
export default function UpcomingAutopays({ autopays = [], monthKey }) {
  const today = todayKey();
  const upcoming = autopays
    .map((a) => ({ ...a, chargeOn: chargeDateInMonth(a, monthKey) }))
    .filter((a) => a.chargeOn && a.chargeOn >= today)
    .sort((a, b) => a.chargeOn.localeCompare(b.chargeOn))
    .slice(0, 4);
  const monthShort = new Date(`${monthKey}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short' });

  return (
    <section className="card">
      <div className="card-head">
        <span className="card-title"><span className="icon-badge"><Icon name="repeat" size={16} /></span>Upcoming autopays</span>
      </div>
      {upcoming.length ? (
        <ul className="upcoming">
          {upcoming.map((a) => {
            const day = Number(a.chargeOn.slice(8));
            const days = day - Number(today.slice(8));
            return (
              <li key={a.id}>
                <span className="date-badge"><small>{monthShort}</small><strong>{day}</strong></span>
                <div className="grow">
                  <strong>{a.name}</strong>
                  <small>{a.category} · {days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`}</small>
                </div>
                <span className="amount num">{formatINR(a.amount)}</span>
              </li>
            );
          })}
        </ul>
      ) : <p className="muted small">No more autopays this month. 🎉</p>}
    </section>
  );
}
