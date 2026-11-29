import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

/**
 * ⋮ button with a small dropdown.
 * items: [{ label, icon, onClick, danger }]
 * `plain`: a quiet grey button for lists on the page background (default is white-on-colour for cards).
 */
export default function KebabMenu({ items, label = 'More options', plain = false }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className={`kebab${plain ? ' plain' : ''}${open ? ' open' : ''}`} ref={ref}>
      <button type="button" className="kebab-btn" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label={label} title={label}>
        <Icon name="more" size={18} stroke={3} />
      </button>
      {open && (
        <div className="kebab-menu" role="menu">
          {items.map((it) => (
            <button
              key={it.label} type="button" role="menuitem"
              className={`kebab-item${it.danger ? ' danger' : ''}`}
              disabled={it.disabled}
              title={it.title}
              onClick={() => { setOpen(false); it.onClick(); }}
            >
              <Icon name={it.icon} size={16} /> {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
