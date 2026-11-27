import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';

const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/**
 * Profile shown in the app. Values saved in the profile win; otherwise falls back to the sign-in account.
 * firstName drops the surname ("Karan Roshan" → "Karan").
 */
export function useProfile() {
  const { user } = useAuth();
  const { data } = useData();
  const p = data.profile || {};
  const fullName = (p.name || user?.name || '').trim();
  const firstName = cap(fullName.split(/\s+/)[0]) || '';
  return {
    fullName,
    firstName,
    initial: (firstName[0] || '?').toUpperCase(),
    email: p.email || user?.email || '',
    phone: p.phone || '',
    photo: p.photo || user?.photoURL || null,
  };
}
