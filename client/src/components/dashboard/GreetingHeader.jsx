import { useEffect, useState } from 'react';
import Icon from '../common/Icon';

const TZ = 'Asia/Kolkata';

const timeFmt = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
const dateFmt = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const hourFmt = new Intl.DateTimeFormat('en-IN', { timeZone: TZ, hour: 'numeric', hourCycle: 'h23' });

const part = (parts, type) => parts.find((p) => p.type === type)?.value ?? '';

/** "01:23:45 PM" in India Standard Time. */
const formatTime = (d) => {
  const p = timeFmt.formatToParts(d);
  return { hms: `${part(p, 'hour')}:${part(p, 'minute')}:${part(p, 'second')}`, period: part(p, 'dayPeriod').toUpperCase() };
};

/** "Thu, 26 Nov, 2026" (short month names: Jan, Feb, Apr, May, Sept…). */
const formatDate = (d) => {
  const p = dateFmt.formatToParts(d);
  return `${part(p, 'weekday')}, ${part(p, 'day')} ${part(p, 'month')}, ${part(p, 'year')}`;
};

const greetingFor = (d) => {
  const h = Number(hourFmt.format(d));
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Good night';
};

/** Live IST clock + date, with a cursive greeting below. Re-renders only itself every second. */
export default function GreetingHeader({ name }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const { hms, period } = formatTime(now);

  return (
    <section className="greet card">
      <div className="greet-text">
        <h1 className="greet-title">{greetingFor(now)}, <span className="greet-name">{name || 'there'}</span></h1>
        <p className="greet-sub"><Icon name="sparkles" size={16} />Here’s how your money looks today.</p>
      </div>
      <div className="greet-clock">
        <div className="clock-time" aria-label={`Current time ${hms} ${period} India Standard Time`}>
          <Icon name="clock" size={16} />
          <strong className="num">{hms} {period}</strong>
        </div>
        <div className="clock-date">
          <Icon name="calendar" size={16} />
          <span>{formatDate(now)}</span>
        </div>
      </div>
    </section>
  );
}
