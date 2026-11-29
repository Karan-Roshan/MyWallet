import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCoins } from '@fortawesome/free-solid-svg-icons';

/**
 * Friendly "nothing here yet" message.
 * `icon`: a Font Awesome solid icon (e.g. faChartPie), drawn in the accent colour; any other element is shown as is.
 */
export default function EmptyState({ icon = faCoins, title, children, action }) {
  const isFa = icon && typeof icon === 'object' && 'iconName' in icon;
  return (
    <div className="empty">
      <div className="empty-icon">{isFa ? <FontAwesomeIcon icon={icon} className="empty-fa" /> : icon}</div>
      <p className="empty-title">{title}</p>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}
