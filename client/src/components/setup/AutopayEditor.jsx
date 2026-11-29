import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Icon from '../common/Icon';
import IconSvg from '../common/IconSvg';
import IconSearchModal from '../common/IconSearchModal';
import { AutopayIconTile, useAutopayLook } from '../common/AutopayIcon';
import { AUTOPAY_PRESETS, AUTOPAY_QUICK_ICONS } from '../../constants/autopays';
import { SWATCHES } from '../../constants/colors';
import { useData } from '../../context/DataContext';
import { FA } from '../../constants/categoryIcons';
import { formatINR, uid } from '../../utils/format';
import { todayKey, dayLabel } from '../../utils/date';
import { cycleFor, addMonthsKey, addDaysKey } from '../../utils/autopays';

const emptyDraft = () => ({ name: '', amount: '', startDate: todayKey(), noEnd: true, endDate: '', category: 'Bills', icon: null, color: null });

/**
 * Add (and, in setup, list/remove) scheduled bills: rent, EMI, Netflix, SIP…
 * Categories are the same as on the Categories page (including your own).
 * `icon` is null (use the category's icon), { kind: 'fa', value } or { kind: 'iconify', value, svg }.
 * `color` is null (use the category's colour) or a chosen swatch.
 */
export default function AutopayEditor({ autopays, onChange, showList = true }) {
  const [draft, setDraft] = useState(emptyDraft);
  const [searching, setSearching] = useState(false);
  const { categories } = useData();
  const set = (k) => (e) => setDraft((d) => ({ ...d, [k]: e.target.value }));

  // What the draft autopay would look like (for the preview tile).
  const preview = {
    category: draft.category,
    ...(draft.color && { color: draft.color }),
    ...(draft.icon?.kind === 'fa' && { fa: draft.icon.value }),
    ...(draft.icon?.kind === 'iconify' && { iconify: draft.icon.value, svg: draft.icon.svg }),
  };
  const look = useAutopayLook(preview);

  // Plain-language summary of the life cycle.
  const cycleHint = (() => {
    if (!draft.startDate) return '';
    const first = cycleFor({ startDate: draft.startDate }, draft.startDate);
    const per = Number(draft.amount) > 0 ? ` · ${formatINR(Number(draft.amount) / first.length)}/day` : '';
    const cycle = `Each cycle runs ${dayLabel(first.start)} – ${dayLabel(first.end)} (${first.length} days)${per}.`;
    if (draft.noEnd) return `${cycle} Repeats every month until you delete it.`;
    if (!draft.endDate || draft.endDate < draft.startDate) return `${cycle} Pick an end date on or after the start date.`;
    const lastEnd = cycleFor({ startDate: draft.startDate }, draft.endDate).end;
    return `${cycle} Last cycle ends ${dayLabel(lastEnd)}${lastEnd !== draft.endDate ? ' (it always completes its month)' : ''}.`;
  })();
  const { color } = look;
  const activeFa = draft.icon ? (draft.icon.kind === 'fa' ? draft.icon.value : null) : look.fa;

  const add = (e) => {
    e.preventDefault();
    if (!draft.name.trim() || !(Number(draft.amount) > 0) || !draft.startDate) return;
    if (!draft.noEnd && (!draft.endDate || draft.endDate < draft.startDate)) return;
    const { icon, color: chosen, noEnd, endDate, ...rest } = draft;
    onChange([...autopays, {
      ...rest,
      ...(chosen && { color: chosen }),
      ...(icon?.kind === 'fa' && { fa: icon.value }),
      ...(icon?.kind === 'iconify' && { iconify: icon.value, svg: icon.svg }),
      name: draft.name.trim(), id: uid(), amount: Number(draft.amount),
      date: Number(draft.startDate.slice(8)), // charged on this day each month
      endDate: noEnd ? null : endDate,
    }]);
    setDraft(emptyDraft());
  };

  return (
    <div>
      {showList && autopays.length > 0 && (
        <ul className="autopay-list">
          {[...autopays].sort((a, b) => a.date - b.date).map((a) => (
            <li key={a.id}>
              <AutopayIconTile autopay={a} size={36} />
              <div className="grow"><strong>{a.name}</strong><small>{a.category} · every month on day {a.date}</small></div>
              <span className="amount num">{formatINR(a.amount)}</span>
              <button className="icon-btn sm danger" type="button" onClick={() => onChange(autopays.filter((x) => x.id !== a.id))} aria-label={`Remove ${a.name}`}><Icon name="trash" size={16} /></button>
            </li>
          ))}
        </ul>
      )}
      <form className="form hscroll-form" onSubmit={add}>
        <div className="field">
          <span className="field-label">Quick add</span>
          <div className="chips">
            {AUTOPAY_PRESETS.map((q) => (
              <button
                type="button" key={q.name}
                className={`chip${draft.name === q.name ? ' active' : ''}`}
                onClick={() => setDraft((d) => ({ ...d, name: q.name, category: q.category, icon: { kind: 'fa', value: q.fa }, color: q.color }))}
              >
                <FontAwesomeIcon icon={FA[q.fa]} fixedWidth style={{ color: q.color }} /> {q.name}
              </button>
            ))}
          </div>
        </div>

        <div className="ap-form-grid">
          <label className="field"><span className="field-label">Name</span><input value={draft.name} onChange={set('name')} placeholder="Netflix" /></label>
          <label className="field"><span className="field-label">Amount</span>
            <div className="money-input"><span>₹</span><input type="number" min="1" value={draft.amount} onChange={set('amount')} placeholder="649" /></div>
          </label>
          <label className="field"><span className="field-label">Start date</span><input type="date" required value={draft.startDate} onChange={set('startDate')} /></label>
          <label className="field"><span className="field-label">Category</span>
            <select value={draft.category} onChange={set('category')}>
              {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </label>
        </div>

        <div className="field">
          <span className="field-label">End date</span>
          <div className="ap-end-row">
            <button
              type="button"
              className={`toggle-btn${draft.noEnd ? ' on' : ''}`}
              aria-pressed={draft.noEnd}
              onClick={() => setDraft((d) => ({ ...d, noEnd: !d.noEnd, endDate: !d.noEnd ? '' : d.endDate || addDaysKey(addMonthsKey(d.startDate, 1), -1) }))}
            >
              <Icon name={draft.noEnd ? 'check' : 'calendar'} size={16} stroke={2.5} />
              No end date
            </button>
            {!draft.noEnd && (
              <input type="date" className="ap-end-input" value={draft.endDate} min={draft.startDate} onChange={set('endDate')} aria-label="End date" />
            )}
          </div>
          <span className="field-hint">{cycleHint}</span>
        </div>

        <div className="field">
          <span className="field-label">Icon</span>
          <div className="ap-icon-row">
            <AutopayIconTile autopay={preview} size={44} />
            <div className="emoji-grid">
              {AUTOPAY_QUICK_ICONS.map((fa) => (
                <button
                  type="button" key={fa}
                  className={`emoji-btn solid${activeFa === fa ? ' active' : ''}`}
                  style={{ color }}
                  onClick={() => setDraft((d) => ({ ...d, icon: { kind: 'fa', value: fa } }))}
                  aria-label={`${fa} icon`} title={fa.replace('-', ' ')}
                >
                  <FontAwesomeIcon icon={FA[fa]} />
                </button>
              ))}
              {draft.icon?.kind === 'iconify' && (
                <button type="button" className="emoji-btn active" onClick={() => setSearching(true)} aria-label="Selected icon">
                  <IconSvg svg={draft.icon.svg} name={draft.icon.value} color={color} size="20px" />
                </button>
              )}
              <button type="button" className="emoji-btn add-icon" onClick={() => setSearching(true)} aria-label="Search more icons" title="Search icons from free icon websites">
                <Icon name="plus" size={18} />
              </button>
            </div>
          </div>
          <span className="field-hint">Tap + to search thousands of free solid icons.</span>
        </div>

        <div className="field">
          <span className="field-label">Colour</span>
          <div className="swatches">
            {SWATCHES.map((c) => (
              <button
                type="button" key={c}
                className={`swatch${color.toLowerCase() === c ? ' active' : ''}`}
                style={{ background: c }}
                onClick={() => setDraft((d) => ({ ...d, color: c }))}
                aria-label={`Colour ${c}`}
              />
            ))}
          </div>
        </div>

        <button className="btn btn-primary" type="submit"><Icon name="plus" size={18} /> Add autopay</button>
      </form>

      {searching && (
        <IconSearchModal
          color={color}
          onClose={() => setSearching(false)}
          onPick={(n, svg) => { setDraft((d) => ({ ...d, icon: { kind: 'iconify', value: n, svg } })); setSearching(false); }}
        />
      )}
    </div>
  );
}
