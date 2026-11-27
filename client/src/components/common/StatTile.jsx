import Icon from './Icon';

export default function StatTile({ icon, label, value, sub, tone = 'var(--accent)' }) {
  return (
    <div className="stat" style={{ '--tone': tone }}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <span className="stat-icon"><Icon name={icon} size={17} /></span>
      </div>
      <div className="stat-value num" title={typeof value === 'string' ? value : undefined}>{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}
