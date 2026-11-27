import { useEffect, useRef, useState } from 'react';
import Modal from './Modal';
import Icon from './Icon';
import IconSvg from './IconSvg';
import { ICON_SOURCES, searchIcons, fetchIconData, sourceOf } from '../../services/iconSearch';

const SUGGESTIONS = ['dog', 'gym', 'baby', 'gift', 'plane', 'coffee', 'car', 'home', 'game', 'pizza', 'heart', 'music'];

/** Search icons from free icon websites (via Iconify) and pick one. onPick(name, svgData). */
export default function IconSearchModal({ color, onPick, onClose }) {
  const [query, setQuery] = useState('');
  const [source, setSource] = useState('all');
  const [results, setResults] = useState([]); // [{ name, svg }]
  const [status, setStatus] = useState('idle'); // idle | loading | done | error
  const [error, setError] = useState('');
  const reqId = useRef(0);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setResults([]); setStatus('idle'); return undefined; }
    const id = ++reqId.current;
    setStatus('loading');
    const t = setTimeout(async () => {
      try {
        const names = await searchIcons(q, source === 'all' ? undefined : [source]);
        const data = await fetchIconData(names);
        if (id !== reqId.current) return;
        setResults(names.map((n) => ({ name: n, svg: data.get(n) })).filter((r) => r.svg));
        setStatus('done');
      } catch (err) {
        if (id !== reqId.current) return;
        setError(err.message || 'Couldn’t reach the icon library.');
        setStatus('error');
      }
    }, 450);
    return () => clearTimeout(t);
  }, [query, source]);

  return (
    <Modal title="Search icons" onClose={onClose}>
      <div className="form">
        <div className="input-icon">
          <Icon name="search" size={18} />
          <input type="search" autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search any icon, e.g. dog, gym, baby, plane…" aria-label="Search icons" />
        </div>

        <div className="chips scroll">
          <button type="button" className={`chip${source === 'all' ? ' active' : ''}`} onClick={() => setSource('all')}>All free sites</button>
          {ICON_SOURCES.map((s) => (
            <button type="button" key={s.prefix} className={`chip${source === s.prefix ? ' active' : ''}`} onClick={() => setSource(s.prefix)} title={`${s.site} · ${s.license}`}>
              {s.name}
            </button>
          ))}
        </div>

        {status === 'idle' && (
          <div className="icon-search-hint">
            <span className="field-label">Try</span>
            <div className="chips">
              {SUGGESTIONS.map((s) => <button type="button" key={s} className="chip" onClick={() => setQuery(s)}>{s}</button>)}
            </div>
          </div>
        )}
        {status === 'loading' && <p className="muted small center">Searching free icon libraries…</p>}
        {status === 'error' && <p className="error"><Icon name="alert" size={16} />{error} Check your internet connection and try again.</p>}
        {status === 'done' && !results.length && <p className="muted small center">No icons found for “{query}”. Try another word.</p>}

        {status === 'done' && results.length > 0 && (
          <>
            <p className="muted small">{results.length} icons · tap one to use it</p>
            <div className="icon-results">
              {results.map((r) => (
                <button type="button" key={r.name} className="icon-result" onClick={() => onPick(r.name, r.svg)} title={`${r.name.split(':')[1]} · ${sourceOf(r.name)?.name || ''}`}>
                  <IconSvg svg={r.svg} color={color} size="26px" />
                </button>
              ))}
            </div>
          </>
        )}

        <p className="icon-credit">
          Free icons from {ICON_SOURCES.map((s) => s.name).join(', ')}, served by <a href="https://iconify.design" target="_blank" rel="noreferrer">Iconify</a>.
        </p>
      </div>
    </Modal>
  );
}
