import { useEffect, useState } from 'react';
import { cachedIcon, fetchIconData, isSafeSvg } from '../../services/iconSearch';

/**
 * Draws an Iconify icon inline in the current text colour.
 * Uses `svg` (saved drawing data) when given, otherwise fetches it once by `name`.
 */
export default function IconSvg({ name, svg, color, size = '1em', className }) {
  const [data, setData] = useState(() => svg || (name ? cachedIcon(name) : null));

  useEffect(() => {
    if (svg) { setData(svg); return undefined; }
    if (!name) return undefined;
    let alive = true;
    const hit = cachedIcon(name);
    if (hit) { setData(hit); return undefined; }
    fetchIconData([name]).then((m) => { if (alive) setData(m.get(name)); });
    return () => { alive = false; };
  }, [name, svg]);

  if (!data || !isSafeSvg(data.body)) {
    return <span className={`icon-svg-placeholder ${className || ''}`} style={{ width: size, height: size }} aria-hidden="true" />;
  }
  return (
    <svg
      className={className}
      width={size} height={size} viewBox={`0 0 ${data.width} ${data.height}`}
      fill="currentColor" style={{ color, display: 'inline-block', verticalAlign: '-0.125em' }}
      aria-hidden="true"
      // Body is checked by isSafeSvg (drawing elements only; no scripts, handlers or links).
      dangerouslySetInnerHTML={{ __html: data.body }}
    />
  );
}
