import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import CategoryIcon from '../common/CategoryIcon';
import Icon from '../common/Icon';
import IconSvg from '../common/IconSvg';
import IconSearchModal from '../common/IconSearchModal';
import { FA } from '../../constants/categoryIcons';
import { SWATCHES } from '../../constants/colors';
import { sourceOf } from '../../services/iconSearch';
import { capitalizeFirst } from '../../utils/format';

/** Quick-pick solid icons (Font Awesome). */
const QUICK_ICONS = [
  { fa: 'tag', label: 'Tag' },
  { fa: 'dog', label: 'Pets' },
  { fa: 'dumbbell', label: 'Gym' },
  { fa: 'pills', label: 'Medicine' },
  { fa: 'graduation-cap', label: 'Study' },
];

const iconOf = (c) => {
  if (c?.iconify) return { kind: 'iconify', value: c.iconify, svg: c.svg };
  if (c?.fa) return { kind: 'fa', value: c.fa };
  if (c?.icon) return { kind: 'emoji', value: c.icon };
  return { kind: 'fa', value: QUICK_ICONS[0].fa };
};

/**
 * Name + icon + colour form, used to create and edit categories.
 * onSubmit({ name, color, fa | iconify+svg | icon }) → return an error string to show it, or nothing on success.
 */
export default function CategoryForm({ initial, submitLabel, onSubmit, onCancel, resetAfterSubmit }) {
  const [name, setName] = useState(initial?.name || '');
  const [icon, setIcon] = useState(() => iconOf(initial));
  const [color, setColor] = useState(initial?.color || SWATCHES[0]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);

  const asCategory = (extra = {}) => ({
    ...(icon.kind === 'iconify' && { iconify: icon.value, svg: icon.svg }),
    ...(icon.kind === 'fa' && { fa: icon.value }),
    ...(icon.kind === 'emoji' && { icon: icon.value }),
    color,
    ...extra,
  });

  const submit = (e) => {
    e.preventDefault();
    const finalName = capitalizeFirst(name);
    if (!finalName) return;
    const err = onSubmit(asCategory({ name: finalName }));
    if (err) { setError(err); return; }
    if (resetAfterSubmit) { setName(''); setError(null); }
  };

  return (
    <form className="form hscroll-form" onSubmit={submit}>
      <div className="row" style={{ alignItems: 'flex-end' }}>
        <span className="cat-bubble" style={{ '--c': color, flex: '0 0 48px', width: 48, height: 48, fontSize: '1.4rem' }}>
          <CategoryIcon category={asCategory()} />
        </span>
        <label className="field">
          <span className="field-label">Name</span>
          <input value={name} onChange={(e) => { setName(e.target.value); setError(null); }} placeholder="Pets, Gym, Health…" maxLength={24} autoCapitalize="words" />
        </label>
      </div>

      <div className="field">
        <span className="field-label">Icon</span>
        <div className="emoji-grid">
          {QUICK_ICONS.map((q) => (
            <button
              type="button" key={q.fa}
              className={`emoji-btn solid${icon.kind === 'fa' && icon.value === q.fa ? ' active' : ''}`}
              onClick={() => setIcon({ kind: 'fa', value: q.fa })}
              aria-label={`${q.label} icon`} title={q.label}
              style={{ color }}
            >
              <FontAwesomeIcon icon={FA[q.fa]} />
            </button>
          ))}
          {/* The category's current icon, if it isn't one of the quick picks */}
          {icon.kind === 'fa' && !QUICK_ICONS.some((q) => q.fa === icon.value) && FA[icon.value] && (
            <button type="button" className="emoji-btn solid active" style={{ color }} aria-label="Current icon"><FontAwesomeIcon icon={FA[icon.value]} /></button>
          )}
          {icon.kind === 'emoji' && <button type="button" className="emoji-btn active" aria-label="Current icon">{icon.value}</button>}
          {icon.kind === 'iconify' && (
            <button type="button" className="emoji-btn active" onClick={() => setSearching(true)} title={`${icon.value} · ${sourceOf(icon.value)?.name || ''}`} aria-label="Selected icon">
              <IconSvg svg={icon.svg} name={icon.value} color={color} size="20px" />
            </button>
          )}
          <button type="button" className="emoji-btn add-icon" onClick={() => setSearching(true)} aria-label="Search more icons" title="Search icons from free icon websites">
            <Icon name="plus" size={18} />
          </button>
        </div>
        <span className="field-hint">Tap + to search thousands of free solid icons.</span>
      </div>

      <div className="field">
        <span className="field-label">Colour</span>
        <div className="swatches">
          {SWATCHES.map((c) => <button type="button" key={c} className={`swatch${color.toLowerCase() === c ? ' active' : ''}`} style={{ background: c }} onClick={() => setColor(c)} aria-label={`Colour ${c}`} />)}
        </div>
      </div>

      {error && <p className="error"><Icon name="alert" size={16} />{error}</p>}

      {onCancel ? (
        <div className="row">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
          <button className="btn btn-primary" disabled={!name.trim()}>{submitLabel}</button>
        </div>
      ) : (
        <button className="btn btn-primary" disabled={!name.trim()}>{submitLabel}</button>
      )}

      {searching && (
        <IconSearchModal
          color={color}
          onClose={() => setSearching(false)}
          onPick={(n, svg) => { setIcon({ kind: 'iconify', value: n, svg }); setSearching(false); }}
        />
      )}
    </form>
  );
}
