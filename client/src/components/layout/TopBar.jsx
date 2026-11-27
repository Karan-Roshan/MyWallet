import Icon from '../common/Icon';
import WalletIcon from '../common/WalletIcon';
import { ThemeButton } from '../common/ThemeToggle';

/** Phone-only top bar: menu, brand and theme. Hidden on tablets and desktops (the sidebar takes over). */
export default function TopBar({ onMenu }) {
  return (
    <header className="topbar">
      <button className="icon-btn menu-btn" onClick={onMenu} aria-label="Open menu"><Icon name="menu" /></button>
      <div className="topbar-brand">
        <span className="brand-mark"><WalletIcon /></span>
        <span className="brand-name">MyWallet</span>
      </div>
      <div className="topbar-actions"><ThemeButton /></div>
    </header>
  );
}
