import { NavLink } from 'react-router-dom';
import WalletIcon from '../common/WalletIcon';
import Icon from '../common/Icon';
import { ThemeSegmented } from '../common/ThemeToggle';
import { useAuth } from '../../context/AuthContext';
import { useProfile } from '../../hooks/useProfile';
import Avatar from '../common/Avatar';
import { NAV_ITEMS } from '../../constants/nav';

/** Slide-in menu for phones (opened from ☰). */
export default function SideMenu({ open, onClose }) {
  const { logout } = useAuth();
  const { fullName, email } = useProfile();
  if (!open) return null;
  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()} aria-label="Menu">
        <div className="drawer-head">
          <div className="topbar-brand">
            <span className="brand-mark"><WalletIcon /></span>
            <div>
              <div className="brand-name">MyWallet</div>
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close menu"><Icon name="x" /></button>
        </div>
        <div className="user-chip">
          <Avatar />
          <div><strong>{fullName}</strong><small>{email}</small></div>
        </div>
        <nav onClick={onClose}>
          {NAV_ITEMS.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => `drawer-link${isActive ? ' active' : ''}`}>
              <Icon name={i.icon} /> {i.label}
            </NavLink>
          ))}
        </nav>
        <div className="drawer-foot">
          <span className="eyebrow">Appearance</span>
          <ThemeSegmented />
          <button className="btn btn-danger btn-block" onClick={logout}><Icon name="logout" size={18} /> Log out</button>
        </div>
      </aside>
    </div>
  );
}
