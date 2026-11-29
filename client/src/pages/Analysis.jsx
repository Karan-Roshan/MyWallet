import { faChartPie } from '@fortawesome/free-solid-svg-icons';
import { useMemo } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import { useData } from '../context/DataContext';
import EmptyState from '../components/common/EmptyState';
import StatTile from '../components/common/StatTile';
import Icon from '../components/common/Icon';
import MonthSwitcher from '../components/common/MonthSwitcher';
import { dayBudget, sumAutopays, spentOn, budgetIncome } from '../utils/budget';
import { daysInMonth, toMonthKey, todayKey } from '../utils/date';
import { formatINR } from '../utils/format';

function ChartTooltip({ active, payload, label, labelPrefix = '' }) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="chart-tooltip">
      <span className="muted">{labelPrefix}{label ?? p.name}</span>
      <strong className="num">{formatINR(p.value)}</strong>
    </div>
  );
}

export default function Analysis() {
  const { month, settings, hasBudget, monthExpenses, categories, savedIn } = useData();
  const spends = useMemo(() => monthExpenses.filter((e) => e.type !== 'income'), [monthExpenses]);
  const nDays = daysInMonth(month);
  const isCurrent = month === toMonthKey();
  const today = todayKey();
  const elapsed = isCurrent ? new Date().getDate() : nDays;

  const byCategory = useMemo(() => {
    const totals = {};
    spends.forEach((e) => { totals[e.category] = (totals[e.category] || 0) + e.amount; });
    return Object.entries(totals)
      .map(([name, value]) => ({ name, value, color: categories.find((c) => c.name === name)?.color || '#94a3b8', icon: categories.find((c) => c.name === name)?.icon }))
      .sort((a, b) => b.value - a.value);
  }, [spends, categories]);

  const daily = useMemo(() => Array.from({ length: nDays }, (_, i) => {
    const key = `${month}-${String(i + 1).padStart(2, '0')}`;
    return { day: i + 1, key, spent: spentOn(spends, key), budget: hasBudget ? dayBudget(settings, key) : 0 };
  }), [spends, month, nDays, settings, hasBudget]);


  const income = budgetIncome(settings);
  const autopays = sumAutopays(settings?.autopays, month);
  const savings = Number(settings?.savingsGoal || 0);
  const spent = spends.reduce((s, e) => s + e.amount, 0);
  const remaining = income - autopays - spent; // savings goal is a target, not subtracted
  // Savings: the goal is a target; "saved" is what was actually left over on finished days.
  const saved = savedIn(month);
  const savedPctRaw = savings > 0 ? Math.round((saved / savings) * 100) : 0; // can go past 100%
  const savedPct = Math.min(100, Math.max(0, savedPctRaw)); // for the bar
  const usedPct = income > 0 ? Math.round(((autopays + spent) / income) * 100) : 0;
  const overDays = hasBudget ? daily.filter((d) => d.day <= elapsed && d.spent > d.budget).length : 0;
  const firstWeekday = new Date(`${month}-01T00:00:00`).getDay();
  const pct = (v) => (income > 0 ? `${Math.max(v, 0) / income * 100}%` : '0%');

  if (!spends.length) {
    return (
      <div className="page">
        <div className="page-header"><h1>Analysis</h1><MonthSwitcher /></div>
        <section className="card"><EmptyState icon={faChartPie} title="No spending to analyse yet">Add a few expenses and your charts will appear here.</EmptyState></section>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Where did the money go?</h1>
        <MonthSwitcher />
      </div>

      <div className="stats-grid three">
        <StatTile icon="wallet" label="Total spent" value={formatINR(spent)} tone="var(--orange)" />
        <StatTile icon="flame" label="Over-budget days" value={`${overDays} / ${elapsed}`} sub={overDays ? 'days above the daily budget' : 'every day on budget.'} tone="var(--red)" />
        <StatTile icon="tag" label="Top category" value={byCategory[0].name} sub={`${formatINR(byCategory[0].value)} spent`} tone="var(--purple)" />
      </div>

      <div className="an-row an-row-a">
        <section className="card">
          <div className="card-head"><span className="card-title"><span className="icon-badge"><Icon name="tag" size={16} /></span>By category</span></div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie isAnimationActive={false} data={byCategory} dataKey="value" nameKey="name" innerRadius={66} outerRadius={96} paddingAngle={3} cornerRadius={6} stroke="none">
                  {byCategory.map((c) => <Cell key={c.name} fill={c.color} />)}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="chart-center"><div><small>Total</small><strong className="num">{formatINR(spent)}</strong></div></div>
          </div>
          <ul className="legend cat-legend">
            {byCategory.map((c) => (
              <li key={c.name}><i style={{ background: c.color }} />{c.name}<span className="muted small" style={{ marginLeft: 'auto', fontWeight: 600 }}>{Math.round((c.value / spent) * 100)}%</span><span style={{ marginLeft: 12 }}>{formatINR(c.value)}</span></li>
            ))}
          </ul>
        </section>
        <section className="card">
          <div className="card-head">
            <span className="card-title"><span className="icon-badge"><Icon name="chart" size={16} /></span>Daily spending vs budget</span>
            <span className="card-sub">dashed line = each day’s budget</span>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={daily} margin={{ left: -12, right: 8, top: 8 }}>
              <defs>
                <linearGradient id="gUnder" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#34d399" /><stop offset="100%" stopColor="#059669" /></linearGradient>
                <linearGradient id="gOver" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fb7185" /><stop offset="100%" stopColor="#e11d48" /></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--muted)' }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={12} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--muted)' }} tickLine={false} axisLine={false} tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k` : v)} />
              <Tooltip content={<ChartTooltip labelPrefix="Day " />} cursor={{ fill: 'var(--surface-2)' }} />
              <Bar isAnimationActive={false} dataKey="spent" radius={[6, 6, 2, 2]} maxBarSize={22}>
                {daily.map((d) => <Cell key={d.key} fill={hasBudget && d.spent > d.budget ? 'url(#gOver)' : 'url(#gUnder)'} />)}
              </Bar>
              {hasBudget && <Line isAnimationActive={false} type="stepAfter" dataKey="budget" stroke="var(--accent)" strokeDasharray="5 5" strokeWidth={1.5} dot={false} activeDot={false} />}
            </ComposedChart>
          </ResponsiveContainer>
        </section>
      </div>

      <div className="an-row an-row-b">
        <section className="card">
          <div className="card-head"><span className="card-title"><span className="icon-badge"><Icon name="target" size={16} /></span>Month at a glance</span></div>
          <div className="glance-head">
            <small>Remaining this month</small>
            <strong className={`num ${remaining < 0 ? 'neg' : ''}`}>{remaining < 0 && '−'}{formatINR(Math.abs(remaining))}</strong>
            <span className="muted small">of {formatINR(income)} income · {usedPct}% used</span>
          </div>
          <div className="split-bar">
            <i style={{ width: pct(autopays), background: 'var(--purple)' }} />
            <i style={{ width: pct(spent), background: 'var(--orange)' }} />
          </div>
          <ul className="legend">
            <li><i style={{ background: 'var(--purple)' }} />Autopays<span>{formatINR(autopays)}</span></li>
            <li>
              <i style={{ background: 'var(--blue)' }} />Savings goal (target)
              {savings > 0 && <em className={`goal-pct${savedPctRaw < 0 ? ' neg' : ''}`}>{savedPctRaw}% saved</em>}
              <span>{formatINR(savings)}</span>
            </li>
            <li><i style={{ background: 'var(--orange)' }} />Spent<span>{formatINR(spent)}</span></li>
            <li><i style={{ background: 'var(--surface-3)' }} />Remaining<span className={remaining < 0 ? 'neg' : 'pos'}>{formatINR(remaining)}</span></li>
          </ul>
          <div className="savings-track">
            <div className="savings-track-head">
              <span><Icon name="piggy" size={16} /> Savings</span>
              <small className="muted">{savings > 0 ? `${savedPctRaw}% of target saved` : 'No target set'}</small>
            </div>
            <div className="savings-track-row">
              <div><small>Savings goal (target)</small><strong className="num">{formatINR(savings)}</strong></div>
              <div><small>Saved so far ({savings > 0 ? `${savedPctRaw}%` : '—'})</small><strong className={`num ${saved < 0 ? 'neg' : 'pos'}`}>{saved < 0 && '−'}{formatINR(Math.abs(saved))}</strong></div>
            </div>
            {savings > 0 && <div className="bar savings-bar"><i style={{ width: `${savedPct}%` }} /></div>}
          </div>
        </section>
        <section className="card">
          <div className="card-head"><span className="card-title"><span className="icon-badge"><Icon name="calendar" size={16} /></span>Budget calendar</span></div>
          <div className="calendar">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i} className="cal-head">{d}</span>)}
            {Array.from({ length: firstWeekday }, (_, i) => <span key={`b${i}`} />)}
            {daily.map((d) => (
              <span
                key={d.key}
                title={`${d.day}: ${formatINR(d.spent)} spent`}
                className={`cal-day${d.spent === 0 || !hasBudget ? '' : d.spent > d.budget ? ' over' : ' under'}${d.key === today ? ' today' : ''}`}
              >{d.day}</span>
            ))}
          </div>
          <div className="cal-legend">
            <span><i style={{ background: 'color-mix(in srgb, var(--green) 40%, transparent)' }} />Under budget</span>
            <span><i style={{ background: 'color-mix(in srgb, var(--red) 45%, transparent)' }} />Over budget</span>
          </div>
        </section>
      </div>
    </div>
  );
}
