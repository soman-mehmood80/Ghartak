import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import { applyTheme, DEFAULT_THEME } from '../utils/theme';

const STORAGE_KEY = 'gt_theme';
const ThemeContext = createContext(null);

function loadCachedTheme() {
  try {
    const cached = localStorage.getItem(STORAGE_KEY);
    return cached ? { ...DEFAULT_THEME, ...JSON.parse(cached) } : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(loadCachedTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const refreshTheme = async () => {
    try {
      const { data } = await api.get('/settings/public');
      const next = { ...DEFAULT_THEME, ...(data?.data?.theme || {}) };
      setTheme(next);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Keep the cached/default theme if settings cannot be loaded.
    }
  };

  useEffect(() => {
    refreshTheme();
    const onUpdate = () => refreshTheme();
    window.addEventListener('gt:theme-updated', onUpdate);
    return () => window.removeEventListener('gt:theme-updated', onUpdate);
  }, []);

  const value = useMemo(() => ({ theme, refreshTheme }), [theme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext) || { theme: DEFAULT_THEME, refreshTheme: () => {} };
}
