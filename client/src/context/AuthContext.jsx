import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => authService.watchAuth((u) => { setUser(u); setLoading(false); }), []);

  const value = useMemo(() => ({
    user,
    loading,
    loginWithGoogle: async (demoAccount) => setUser(await authService.loginWithGoogle(demoAccount)),
    realGoogleSignIn: authService.realGoogleSignIn,
    sendOtp: authService.sendOtp,
    verifyOtp: async (email, code, name) => setUser(await authService.verifyOtp(email, code, name)),
    accountExists: authService.accountExists,
    logout: async () => { await authService.logout(); setUser(null); },
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
