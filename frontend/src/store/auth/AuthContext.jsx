import React, { createContext, useCallback, useMemo, useState } from 'react';
import { clearAuth, getAuth, setAuth } from './authStore.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuthState] = useState(() => getAuth());

  const login = useCallback(({ username, role, password }) => {
    const token = typeof window !== 'undefined' ? window.btoa(`${username}:${password}`) : '';
    const next = { username, role, basic: token ? `Basic ${token}` : '' };
    setAuth(next);
    setAuthState(next);
  }, []);

  const logout = useCallback(() => {
    clearAuth();
    setAuthState(null);
  }, []);

  const value = useMemo(() => ({ auth, login, logout }), [auth, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
