/**
 * Free icon search through Iconify (https://iconify.design), which serves icons from many free,
 * open-licence icon sets. Only the search word and icon names are sent; nothing about the user.
 *
 * Icons are fetched as JSON in batches (one request per icon set) and drawn inline, instead of one
 * <img> request per icon: that avoids Iconify's rate limit (HTTP 429) and lets us recolour locally.
 */
const API = 'https://api.iconify.design';

/** Free, solid single-colour icon sets offered in the picker (all open-source licences). */
export const ICON_SOURCES = [
  { prefix: 'fa6-solid', name: 'Font Awesome', site: 'fontawesome.com', license: 'CC BY 4.0' },
  { prefix: 'mdi', name: 'Material Design Icons', site: 'pictogrammers.com', license: 'Apache 2.0' },
  { prefix: 'material-symbols', name: 'Google Material Symbols', site: 'fonts.google.com/icons', license: 'Apache 2.0' },
  { prefix: 'tabler', name: 'Tabler Icons', site: 'tabler.io/icons', license: 'MIT' },
  { prefix: 'lucide', name: 'Lucide', site: 'lucide.dev', license: 'ISC' },
  { prefix: 'ph', name: 'Phosphor', site: 'phosphoricons.com', license: 'MIT' },
];

export const sourceOf = (name) => ICON_SOURCES.find((s) => name.startsWith(`${s.prefix}:`));

/** Search icons. Returns names like "mdi:dog". */
export async function searchIcons(query, prefixes = ICON_SOURCES.map((s) => s.prefix), limit = 64) {
  const params = new URLSearchParams({ query, limit: String(limit), prefixes: prefixes.join(',') });
  const res = await fetch(`${API}/search?${params}`);
  if (res.status === 429) throw new Error('Too many searches. Please wait a few seconds and try again.');
  if (!res.ok) throw new Error('Icon search is unavailable right now.');
  const data = await res.json();
  return data.icons || [];
}

/** Rejects anything that isn't plain SVG drawing markup (no scripts, event handlers or links). */
const UNSAFE = /<\s*(script|foreignObject|iframe|object|embed|use|image|a)\b|\son\w+\s*=|javascript:|href\s*=/i;
const safe = (body) => typeof body === 'string' && body.length < 20000 && !UNSAFE.test(body);

const cache = new Map(); // "prefix:name" → { body, width, height } | null

/**
 * Fetch drawing data for icons: Map of name → { body, width, height }.
 * One request per icon set; results are cached.
 */
export async function fetchIconData(names) {
  const missing = names.filter((n) => !cache.has(n));
  const byPrefix = {};
  missing.forEach((n) => {
    const [prefix, icon] = n.split(':');
    (byPrefix[prefix] ||= []).push(icon);
  });
  await Promise.all(Object.entries(byPrefix).map(async ([prefix, icons]) => {
    try {
      const res = await fetch(`${API}/${prefix}.json?icons=${icons.join(',')}`);
      if (!res.ok) return;
      const data = await res.json();
      icons.forEach((icon) => {
        const key = `${prefix}:${icon}`;
        const alias = data.aliases?.[icon]?.parent;
        const entry = data.icons?.[icon] || (alias && data.icons?.[alias]);
        if (entry && safe(entry.body)) {
          cache.set(key, { body: entry.body, width: entry.width || data.width || 24, height: entry.height || data.height || 24 });
        } else {
          cache.set(key, null);
        }
      });
    } catch { /* offline or blocked: leave uncached so it can retry later */ }
  }));
  return new Map(names.map((n) => [n, cache.get(n) || null]));
}

export const cachedIcon = (name) => cache.get(name) || null;
export const isSafeSvg = safe;
