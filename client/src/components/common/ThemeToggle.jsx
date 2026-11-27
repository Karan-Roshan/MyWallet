import Icon from './Icon';
import { useTheme } from '../../hooks/useTheme';

const OPTIONS = [
  { value: 'light', label: 'Light', icon: 'sun' },
  { value: 'dark', label: 'Dark', icon: 'moon' },
];

/** Icon button that switches between light and dark. */
export function ThemeButton() {
  const [theme, setTheme] = useTheme();
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button className="icon-btn soft" onClick={() => setTheme(next)} title={`Switch to ${next} mode`} aria-label={`Switch to ${next} mode`}>
      <Icon name={theme === 'dark' ? 'moon' : 'sun'} size={18} />
    </button>
  );
}

/** Light / Dark segmented control. */
export function ThemeSegmented() {
  const [theme, setTheme] = useTheme();
  return (
    <div className="segmented" role="radiogroup" aria-label="Theme">
      {OPTIONS.map((o) => (
        <button key={o.value} role="radio" aria-checked={theme === o.value} className={theme === o.value ? 'active' : ''} onClick={() => setTheme(o.value)}>
          <Icon name={o.icon} size={16} /> {o.label}
        </button>
      ))}
    </div>
  );
}
