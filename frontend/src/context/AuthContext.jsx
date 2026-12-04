import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('gt_user') || 'null'); } catch { return null; }
  });
  const [token, setToken] = useState(() => localStorage.getItem('gt_token') || '');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function boot() {
      if (!token) { if (mounted) setLoading(false); return; }
      try {
        const { data } = await api.get('/auth/me');
        if (!mounted) return;
        setUser(data.data.user);
        localStorage.setItem('gt_user', JSON.stringify(data.data.user));
      } catch {
        if (!mounted) return;
        localStorage.removeItem('gt_token');
        localStorage.removeItem('gt_user');
        setToken('');
        setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    boot();
    return () => { mounted = false; };
  }, [token]);

  const persistAuth = (nextToken, nextUser) => {
    setToken(nextToken);
    setUser(nextUser);
    localStorage.setItem('gt_token', nextToken);
    localStorage.setItem('gt_user', JSON.stringify(nextUser));
  };

  const login = async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    persistAuth(data.data.token, data.data.user);
    return data.data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    persistAuth(data.data.token, data.data.user);
    return data.data.user;
  };

  const logout = () => {
    localStorage.removeItem('gt_token');
    localStorage.removeItem('gt_user');
    setToken('');
    setUser(null);
  };

  const refreshMe = async () => {
    const { data } = await api.get('/auth/me');
    setUser(data.data.user);
    localStorage.setItem('gt_user', JSON.stringify(data.data.user));
    return data.data.user;
  };

  const value = {
    user, token, loading, isAuthed: !!user, isAdmin: user?.role === 'admin', isRider: user?.role === 'rider',
    login, register, logout, refreshMe, setUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
