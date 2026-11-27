import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, tokenStore } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  useEffect(() => {
    if (!tokenStore.get()) return;
    api('/auth/me')
      .then(setUser)
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  const login = useCallback(async (identificador, credencial) => {
    const { token, user: u } = await api('/auth/login', { method: 'POST', body: { identificador, credencial } });
    tokenStore.set(token);
    setUser(u);
    return u;
  }, []);

  /** Guarda un token emitido por el servidor (login con Microsoft) y carga el usuario. */
  const loginConToken = useCallback(async (token) => {
    tokenStore.set(token);
    try {
      const u = await api('/auth/me');
      setUser(u);
      return u;
    } catch (e) {
      tokenStore.clear();
      throw e;
    }
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, loginConToken, logout, setUser }),
    [user, loading, login, loginConToken, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
