import { useEffect, useRef } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import WalletIcon from './components/common/WalletIcon';
import { useAuth } from './context/AuthContext';
import { useData } from './context/DataContext';
import AppLayout from './components/layout/AppLayout';
import SetupWizard from './components/setup/SetupWizard';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Calendar from './pages/Calendar';
import Autopays from './pages/Autopays';
import Analysis from './pages/Analysis';
import Categories from './pages/Categories';
import Profile from './pages/Profile';
import PaymentMethods from './pages/PaymentMethods';

export default function App() {
  const { user, loading } = useAuth();
  const { ready, data } = useData();
  const location = useLocation();
  const navigate = useNavigate();
  const landedFor = useRef(null);

  // Always open on Report: on first load, reload, after logging in, and after first-time setup.
  const inApp = Boolean(user && ready && data.setupDone);
  useEffect(() => {
    if (!inApp) { landedFor.current = null; return; }
    if (landedFor.current === user.uid) return;
    landedFor.current = user.uid;
    if (location.pathname !== '/') navigate('/', { replace: true });
  }, [inApp, user, location.pathname, navigate]);

  if (loading || (user && !ready)) return <div className="splash"><span className="brand-mark"><WalletIcon /></span></div>;
  if (!user) return <Login />;
  if (!data.setupDone) return <SetupWizard />;

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="calendar" element={<Calendar />} />
        <Route path="records" element={<Navigate to="/" replace />} />
        <Route path="autopays" element={<Autopays />} />
        <Route path="analysis" element={<Analysis />} />
        <Route path="categories" element={<Categories />} />
        <Route path="payments" element={<PaymentMethods />} />
        <Route path="profile" element={<Profile />} />
        <Route path="account" element={<Navigate to="/profile" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
