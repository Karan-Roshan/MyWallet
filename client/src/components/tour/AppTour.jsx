import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faWallet, faCalculator, faPiggyBank, faMicrophone, faReceipt, faCalendarDays, faArrowsRotate, faChartPie, faTags,
  faCreditCard, faChampagneGlasses, faCalendarCheck, faCoins, faScissors, faSackDollar, faArrowLeft, faArrowRight, faCheck,
} from '@fortawesome/free-solid-svg-icons';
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
      {toSavings >= 1 && <p className="tour-math-note">The little bit cut off by rounding ({formatINR(Math.round(toSavings))} this month) goes straight to your savings.</p>}
    </div>
  );
}

const SAVING_WAYS = [
  { icon: faCalendarCheck, title: 'Unspent money', text: 'Whatever’s left of a day’s budget is saved when the day ends.' },
  { icon: faCoins, title: 'Round-ups', text: 'Pay ₹247 and we count ₹250, so ₹3 goes to savings.' },
  { icon: faScissors, title: 'Budget rounding', text: 'Your daily budget is rounded down, and the difference is saved.' },
  { icon: faSackDollar, title: 'Extra income', text: 'Bonuses and other income go straight into savings.' },
];

function SavingsWays() {
  return (
    <ul className="tour-ways">
      {SAVING_WAYS.map((w) => (
        <li key={w.title}>
          <span className="tour-way-icon"><FontAwesomeIcon icon={w.icon} /></span>
          <div><strong>{w.title}</strong><span>{w.text}</span></div>
        </li>
      ))}
    </ul>
  );
}

const STEPS = [
  {
    route: '/', target: ['.hero'], icon: faWallet, title: 'Today’s budget',
    text: 'This is how much you can spend today. The ring fills up as you spend: green means you’re on track, yellow means you’re getting close, and red means you’ve gone over.',
  },
  {
    route: '/', target: ['.hero-meta', '.hero'], top: true, icon: faCalculator, title: 'How your daily budget is made',
    text: 'We take your monthly income, set aside your autopays, and share the rest equally across the month. That’s your Base / day.',
    extra: 'budget',
  },
  {
    route: '/', target: ['.savings-btn'], top: true, icon: faPiggyBank, title: 'Your savings grow by themselves',
    text: 'Tap the piggy bank any time to see your total. There’s nothing else you need to do. Your savings grow in four ways:',
    extra: 'savings',
  },
  {
    route: '/', target: ['.fab-stack'], icon: faMicrophone, title: 'Add expenses',
    text: 'Just tap the mic and say it, for example “Coffee 250 and Uber 320 yesterday at 9 am”. We’ll pick up the amount, date and time for you. Prefer typing? Tap +.',
  },
  {
    route: '/', target: ['.tx-day', '.tx-card'], top: true, icon: faReceipt, title: 'Transactions',
    text: 'All your entries for the month, grouped by day. Tap ⋮ to edit or delete one, or use Export to download the month as a spreadsheet.',
  },
  {
    route: '/calendar', target: ['.cal-cell.is-today', '.cal-cell', '.cal-card'], icon: faCalendarDays, title: 'Calendar',
    text: 'Each day shows its budget, what’s left and what you spent. Green days stayed on budget and red days went over. Tap any day to see its details.',
  },
  {
    route: '/autopays', target: ['.autopay-rows li', '.pay-add.add-row'], top: true, icon: faArrowsRotate, title: 'Autopays',
    text: 'Add your rent, EMIs, subscriptions and SIPs once, and they’ll repeat every month. They’re set aside first, so your daily budget only shows money you can really spend.',
  },
  {
    route: '/analysis', target: ['section.card:has(.cat-legend) .chart-wrap', '.stats-grid', '.page .card'], icon: faChartPie, title: 'Analysis',
    text: 'See where your money goes, how each day compared with its budget, and how close you are to your savings goal.',
  },
  {
    route: '/categories', target: ['.cat-tile', '.cat-tiles'], icon: faTags, title: 'Categories',
    text: 'See how much went to each category this month. You can create your own with any icon and colour, or tap ⋮ to edit one.',
  },
  {
    route: '/payments', target: ['.pay-row', 'section.card:has(.pay-list)'], icon: faCreditCard, title: 'Payment Methods',
    text: 'UPI, cash, cards and wallets, with how much you’ve spent through each. Feel free to add your own, like “HDFC Credit Card”.',
  },
  {
    route: '/', icon: faChampagneGlasses, title: 'You’re all set!', finale: true,
    text: 'Thanks for taking the tour! Why not add your first expense now? Just tap the mic and say it. Happy saving!',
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

      <div className={`tour-card${visible ? ' is-visible' : ''}${step.finale ? ' is-finale' : ''}`} ref={cardRef} tabIndex={-1} style={{ top, left }}>
        <div className="tour-head">
          <span className="tour-icon"><FontAwesomeIcon icon={step.icon} /></span>
          <span className="tour-count">{shown + 1} / {STEPS.length}</span>
          {!last && <button type="button" className="tour-skip" onClick={onDone}>Skip tour</button>}
        </div>
        <h3>{step.title}</h3>
        <p>{step.text}</p>
        {step.extra === 'budget' && <BudgetMath settings={settingsFor(monthKey)} monthKey={monthKey} />}
        {step.extra === 'savings' && <SavingsWays />}
        <div className="tour-progress" aria-hidden="true"><i style={{ width: `${((shown + 1) / STEPS.length) * 100}%` }} /></div>
        <div className="tour-actions">
          {shown > 0 && <button type="button" className="btn btn-secondary" onClick={back} disabled={!visible}><FontAwesomeIcon icon={faArrowLeft} /> Back</button>}
          <button type="button" className="btn btn-primary" onClick={next} disabled={!visible}>
            {last ? <>Let’s go <FontAwesomeIcon icon={faCheck} /></> : <>Next <FontAwesomeIcon icon={faArrowRight} /></>}
          </button>
        </div>
      </div>
    </div>
  );
}
