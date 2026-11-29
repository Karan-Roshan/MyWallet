import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Icon from '../common/Icon';
import { useData } from '../../context/DataContext';
import { toMonthKey, daysInMonth, monthLabel } from '../../utils/date';
import { sumAutopays, roundBudget, roundingSaved } from '../../utils/budget';
import { formatINR } from '../../utils/format';

/**
 * The app tour: one step at a time, it goes to the right page, dims the screen and highlights
 * the part it's talking about. `target` is a list of CSS selectors; the first visible one is used.
 * No target (or none found) → the card is shown in the middle of the screen.
 *
 * Moving between steps: the card fades out, the highlight glides to the next target (after the page
 * has changed and scrolled), and only then does the card fade back in, already in its new place.
 */

/** "How your daily budget is made", with the user's own numbers (or an example when no budget is set). */
function BudgetMath({ settings, monthKey }) {
  const own = Number(settings?.income) > 0;
  const income = own ? Number(settings.income) : 60000;
  const autopays = own ? sumAutopays(settings.autopays, monthKey) : 15000;
  const days = own ? daysInMonth(monthKey) : 30;
  const spendable = Math.max(income - autopays, 0);
  const raw = spendable / days;
  const base = roundBudget(raw);
  const toSavings = own ? roundingSaved(settings, monthKey) : (raw - base) * days;
  return (
    <div className="tour-math">
      <span className="tour-math-cap">{own ? `Your ${monthLabel(monthKey)}` : 'Example'}</span>
      <div><span>Monthly income</span><strong>{formatINR(income)}</strong></div>
      <div><span>− Autopays this month</span><strong>{formatINR(autopays)}</strong></div>
      <div className="sum"><span>= Money to spend</span><strong>{formatINR(spendable)}</strong></div>
      <div><span>÷ {days} days</span><strong>{formatINR(Math.floor(raw))} / day</strong></div>
      <div className="total"><span>Rounded down: your Base / day</span><strong>{formatINR(base)}</strong></div>
      {toSavings >= 1 && <p className="tour-math-note">The bit cut off by rounding, {formatINR(Math.round(toSavings))} this month, goes straight to your savings.</p>}
    </div>
  );
}

const SAVING_WAYS = [
  { icon: 'calendar', title: 'Unspent money each day', text: 'When a day ends, whatever is left of its budget is saved. Overspending takes it back out.' },
  { icon: 'check', title: 'Round-ups', text: 'Every expense counts rounded up to the next ₹10: pay ₹247, ₹250 is counted and ₹3 is saved instantly.' },
  { icon: 'target', title: 'Budget rounding', text: 'Your daily budget is rounded down to a tidy amount; the difference is saved when the month starts.' },
  { icon: 'plus', title: 'Income you add', text: 'Extra income (a bonus, freelance work…) goes straight into savings.' },
];

function SavingsWays() {
  return (
    <ul className="tour-ways">
      {SAVING_WAYS.map((w) => (
        <li key={w.title}>
          <span className="tour-way-icon"><Icon name={w.icon} size={14} stroke={2.5} /></span>
          <div><strong>{w.title}</strong><span>{w.text}</span></div>
        </li>
      ))}
    </ul>
  );
}

const STEPS = [
  {
    route: '/', icon: 'sparkles', title: 'Welcome to MyWallet 👋',
    text: 'A quick tour of how everything works, about a minute. Use Next and Back to move between steps, or Skip any time.',
  },
  {
    route: '/', target: ['.greet'], icon: 'home', title: 'Your Report',
    text: 'This is your home page. Everything about today’s money starts here.',
  },
  {
    route: '/', target: ['.month-switcher'], icon: 'calendar', title: 'Switch months',
    text: 'Use the arrows to look back at earlier months or plan the next one. Every page follows the month you pick.',
  },
  {
    route: '/', target: ['.hero'], icon: 'wallet', title: 'Today’s budget',
    text: 'The big number is what you can still spend today. The ring shows how much of today’s budget is used: green is fine, yellow is close, red is over.',
  },
  {
    route: '/', target: ['.hero-meta', '.hero'], top: true, icon: 'wallet', title: 'How your daily budget is made',
    text: 'Your monthly money is shared out equally across the days of the month, after setting aside what autopays will take. That’s the Base / day shown here.',
    extra: 'budget',
  },
  {
    route: '/', target: ['.savings-btn'], top: true, icon: 'piggy', title: 'Your savings grow by themselves',
    text: 'Tap the piggy bank to see your total; it hides again after 5 seconds. You don’t move money anywhere. It’s saved automatically in four ways:',
    extra: 'savings',
  },
  {
    route: '/', target: ['.hero-edit.icon-only', '.hero-cta'], icon: 'edit', title: 'Set or edit your budget',
    text: 'Change this month’s income or savings goal here. Your daily budget updates straight away. The savings goal is a target to reach; it isn’t taken out of your budget.',
  },
  {
    route: '/', target: ['.fab-stack'], icon: 'mic', title: 'Add expenses',
    text: 'Tap the mic and just say it: “Coffee 250 and Uber 320 yesterday at 9 am”. The date and time are picked up from what you say. Or tap + to type an entry.',
  },
  {
    route: '/', target: ['.tx-day', '.tx-card'], top: true, icon: 'records', title: 'Transactions',
    text: 'Every entry this month, grouped by day with the day’s total. Use ⋮ on an entry to edit or delete it, and Export (above the list) to download the month as a spreadsheet.',
  },
  {
    route: '/', target: ['.sidebar .nav-items'], icon: 'menu', title: 'Move around',
    text: 'Report, Calendar, Autopays and Analysis are always one tap away here. Let’s look at each one.',
  },
  {
    route: '/calendar', target: ['.cal-cell.is-today', '.cal-cell', '.cal-card'], icon: 'calendar', title: 'Calendar',
    text: 'Each day shows its Budget, what’s left (Rest) and what you spent. Green days stayed within budget, red ones went over. Tap a day to see its expenses.',
  },
  {
    route: '/autopays', target: ['.autopay-rows li', '.pay-add.add-row'], top: true, icon: 'repeat', title: 'Autopays',
    text: 'Rent, EMIs, subscriptions and SIPs that leave automatically. Add them once and they repeat every month, each with its due date and status. Each one is spread over the days of its cycle, so your daily budget only counts money you can really spend.',
  },
  {
    route: '/analysis', target: ['section.card:has(.cat-legend) .chart-wrap', '.stats-grid', '.page .card'], icon: 'chart', title: 'Analysis',
    text: 'See where your money goes: spending by category, each day against its budget, and how close you are to your savings goal.',
  },
  {
    route: '/', target: ['.menu-btn', '.sidebar .nav-items'], icon: 'menu', title: 'More in the menu',
    text: 'Categories, Payment Methods and your Profile live here, along with light/dark mode and Log out.',
  },
  {
    route: '/categories', target: ['.cat-tile', '.cat-tiles'], icon: 'tag', title: 'Categories',
    text: 'How much went to each category this month. Create your own with any icon and colour, or use ⋮ to edit or delete one.',
  },
  {
    route: '/payments', target: ['.pay-row', 'section.card:has(.pay-list)'], icon: 'card', title: 'Payment Methods',
    text: 'UPI, cash, cards and wallets, with what you spent through each. Add your own, like “HDFC Credit Card”.',
  },
  {
    route: '/profile', target: ['.profile-hero'], icon: 'user', title: 'Your profile',
    text: 'Your details and appearance settings. You can take this tour again from here any time.',
  },
  {
    route: '/', icon: 'check', title: 'You’re all set! 🎉',
    text: 'Start by adding today’s first expense: tap the mic and say it. Happy saving!',
  },
];

const PAD = 8; // space around the highlighted element
const EDGE = 12; // keep the card this far from the screen edges
const GAP = 14; // space between the highlight and the card
const FADE_MS = 160;

/** First element from the selector list that's actually on screen. */
function findTarget(selectors = []) {
  for (const sel of selectors) {
    let el = null;
    try { el = document.querySelector(sel); } catch { /* selector not supported */ }
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden') return el;
    }
  }
  return null;
}

const sameRect = (a, b) => a && b && Math.abs(a.top - b.top) < 0.5 && Math.abs(a.left - b.left) < 0.5
  && Math.abs(a.width - b.width) < 0.5 && Math.abs(a.height - b.height) < 0.5;

export default function AppTour({ onDone }) {
  const [i, setI] = useState(0); // the step we're moving to
  const [shown, setShown] = useState(0); // the step whose text is in the card
  const [rect, setRect] = useState(null); // highlight position (null = nothing highlighted)
  const [settled, setSettled] = useState(false); // highlight has stopped moving for step i
  const [card, setCard] = useState({ w: 0, h: 0 });
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { setMonth, settingsFor } = useData();
  const cardRef = useRef(null);
  const step = STEPS[shown];
  const last = shown === STEPS.length - 1;
  const visible = settled && shown === i;
  const monthKey = toMonthKey();

  // The tour talks about the current month.
  useEffect(() => { setMonth(monthKey); }, [setMonth, monthKey]);

  useEffect(() => {
    const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // New step: fade the card out, go to its page, and swap the text once the card is invisible.
  useEffect(() => {
    setSettled(false);
    if (pathname !== STEPS[i].route) navigate(STEPS[i].route);
    const t = setTimeout(() => setShown(i), FADE_MS);
    return () => clearTimeout(t);
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  // Find the step's element (the page may still be loading), scroll it into view, and follow it.
  // "Settled" once it has stayed still for a few frames (smooth scrolling finished).
  useLayoutEffect(() => {
    const targets = STEPS[i].target;
    if (!targets) { setRect(null); const t = setTimeout(() => setSettled(true), FADE_MS); return () => clearTimeout(t); }
    let el = null;
    let frame;
    let scrolled = false;
    let still = 0;
    let prev = null;
    const started = performance.now();
    const tick = () => {
      if (!el || !el.isConnected) el = findTarget(targets);
      if (el) {
        if (!scrolled) {
          const r = el.getBoundingClientRect();
          if (STEPS[i].top) {
            // Bring it near the top of the screen so the card has room underneath.
            const want = 84;
            if (Math.abs(r.top - want) > 24) window.scrollTo({ top: Math.max(0, window.scrollY + r.top - want), behavior: 'smooth' });
          } else if (r.top < 70 || r.bottom > window.innerHeight - 90) {
            // Only scroll when it isn't comfortably on screen already.
            el.scrollIntoView({ block: 'center', behavior: 'smooth' });
          }
          scrolled = true;
        }
        const r = el.getBoundingClientRect();
        const next = { top: r.top, left: r.left, width: r.width, height: r.height };
        if (sameRect(prev, next)) still += 1; else { still = 0; setRect(next); }
        prev = next;
        if (still === 6) setSettled(true);
      } else if (performance.now() - started > 1200) {
        setRect(null); // not on this screen: show the card in the middle
        setSettled(true);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [i, pathname]);

  // Measure the card whenever its content changes (before it's painted).
  useLayoutEffect(() => {
    const el = cardRef.current;
    if (!el) return undefined;
    const measure = () => setCard((c) => (c.w === el.offsetWidth && c.h === el.offsetHeight ? c : { w: el.offsetWidth, h: el.offsetHeight }));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [shown]);

  const next = useCallback(() => (i === STEPS.length - 1 ? onDone() : setI((n) => Math.min(n + 1, STEPS.length - 1))), [i, onDone]);
  const back = useCallback(() => setI((n) => Math.max(0, n - 1)), []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') { onDone(); return; }
      if (!visible) return; // wait until the step has arrived
      else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft') back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, back, onDone, visible]);

  useEffect(() => { if (visible) cardRef.current?.focus({ preventScroll: true }); }, [visible]);

  // Highlight: around the element, or shrunk to a point in the middle when nothing is highlighted.
  const spot = rect
    ? { top: rect.top - PAD, left: rect.left - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2, radius: 18 }
    : { top: vp.h / 2, left: vp.w / 2, width: 0, height: 0, radius: 0 };

  // Card: right below the highlight if it fits, else right above it, else at the screen edge with more room;
  // lined up with the highlight but kept on screen. Centred when nothing is highlighted.
  let top = (vp.h - card.h) / 2;
  let left = (vp.w - card.w) / 2;
  if (rect) {
    const above = spot.top - GAP;
    const below = spot.top + spot.height + GAP;
    if (below + card.h <= vp.h - EDGE) top = below;
    else if (above - card.h >= EDGE) top = above - card.h;
    else top = vp.h - below > above ? vp.h - EDGE - card.h : EDGE;
    left = spot.left + spot.width / 2 - card.w / 2;
  }
  top = Math.min(Math.max(top, EDGE), Math.max(EDGE, vp.h - EDGE - card.h));
  left = Math.min(Math.max(left, EDGE), Math.max(EDGE, vp.w - EDGE - card.w));

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label="App tour" aria-live="polite">
      <div
        className="tour-spot"
        style={{ top: spot.top, left: spot.left, width: spot.width, height: spot.height, borderRadius: spot.radius }}
      />

      <div className={`tour-card${visible ? ' is-visible' : ''}`} ref={cardRef} tabIndex={-1} style={{ top, left }}>
        <div className="tour-head">
          <span className="tour-icon"><Icon name={step.icon} size={20} /></span>
          <span className="tour-count">{shown + 1} / {STEPS.length}</span>
          {!last && <button type="button" className="tour-skip" onClick={onDone}>Skip tour</button>}
        </div>
        <h3>{step.title}</h3>
        <p>{step.text}</p>
        {step.extra === 'budget' && <BudgetMath settings={settingsFor(monthKey)} monthKey={monthKey} />}
        {step.extra === 'savings' && <SavingsWays />}
        <div className="tour-progress" aria-hidden="true"><i style={{ width: `${((shown + 1) / STEPS.length) * 100}%` }} /></div>
        <div className="tour-actions">
          {shown > 0 && <button type="button" className="btn btn-secondary" onClick={back} disabled={!visible}><Icon name="arrowLeft" size={16} /> Back</button>}
          <button type="button" className="btn btn-primary" onClick={next} disabled={!visible}>
            {last ? <>Get started <Icon name="check" size={16} /></> : shown === 0 ? <>Start tour <Icon name="arrowRight" size={16} /></> : <>Next <Icon name="arrowRight" size={16} /></>}
          </button>
        </div>
      </div>
    </div>
  );
}
