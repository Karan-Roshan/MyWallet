import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faWallet, faBuildingColumns, faCoins, faMobileScreen } from '@fortawesome/free-solid-svg-icons';
import { faCcVisa } from '@fortawesome/free-brands-svg-icons';

/** Font Awesome icon for each payment type. */
const ICONS = {
  UPI: faMobileScreen, // fa-solid fa-mobile-screen
  Card: faCcVisa, // fa-brands fa-cc-visa
  Cash: faCoins, // fa-solid fa-coins
  'Net Banking': faBuildingColumns, // fa-solid fa-building-columns
  Wallet: faWallet, // fa-solid fa-wallet
};

export default function PaymentIcon({ type, className }) {
  return <FontAwesomeIcon icon={ICONS[type] || faWallet} className={className} fixedWidth />;
}
