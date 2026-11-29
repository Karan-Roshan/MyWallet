import { NavLink } from 'react-router-dom';
import WalletIcon from '../common/WalletIcon';
import Icon from '../common/Icon';
import { NAV_ITEMS } from '../../constants/nav';
import { useAuth } from '../../context/AuthContext';
import { useProfile } from '../../hooks/useProfile';
import Avatar from '../common/Avatar';
import { ThemeButton } from '../common/ThemeToggle';
import { useData } from '../../context/DataContext';

/** Bottom tab bar on phones, fixed left sidebar on tablets and desktops. */
export default function Sidebar({ onVoice }) {
  const { logout } = useAuth();
  const { fullName, email } = useProfile();
  const { setTourPending } = useData();
  return (
    <nav className="sidebar" aria-label="Main">
      <div className="sidebar-brand">
        <span className="brand-mark"><WalletIcon /></span>
        <div>
          <div className="brand-name">MyWallet</div>
        </div>
        <ThemeButton />
      </div>

      <div className="sidebar-section">Menu</div>
      <div className="nav-items">
        {NAV_ITEMS.map((i) => (
          <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => `nav-item${isActive ? ' active' : ''}${i.mobile === false ? ' desktop-nav' : ''}`}>
            <span className="nav-icon"><Icon name={i.icon} size={20} /></span>
            <span>{i.label}</span>
          </NavLink>
        ))}
        {/* Tablets/desktops only: on phones it's in the ☰ menu */}
        <button type="button" className="nav-item desktop-nav tour-link" onClick={() => setTourPending(true)}>
          <span className="nav-icon"><Icon name="sparkles" size={20} /></span>
          <span>Guided Tour</span>
        </button>
      </div>

      <div className="sidebar-foot">
        <div className="sidebar-cta">
          <strong>Just say it</strong>
          <p>“Spent 250 on coffee and 600 on Blinkit”</p>
          <button className="btn btn-sm" onClick={onVoice}><Icon name="mic" size={16} /> Speak an expense</button>
        </div>
        <div className="user-chip">
          <Avatar />
          <div>
            <strong>{fullName}</strong>
            <small>{email}</small>
          </div>
          <button className="icon-btn sm danger" onClick={logout} aria-label="Log out" title="Log out"><Icon name="logout" size={17} /></button>
        </div>
      </div>
    </nav>
  );
}
