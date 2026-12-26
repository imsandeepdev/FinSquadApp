import React, {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from 'react';
import { DarkTheme } from '../../res/colors/DarkTheme';
import { LightTheme } from '../../res/colors/LightTheme';
import { AppThemeTypes } from '../../res/colors/theme.types';
import { keepPending, loadPending } from '../../reduxSaga/Config';

/** Dark mode is the phone's own setting: kept on the phone, also across a logout. */
const THEME_KEY = 'theme.mode';
// import { LightTheme, DarkTheme } from './theme';

interface ThemeContextProps {
  theme: AppThemeTypes;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextProps | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

export const ThemeProvider = ({ children }: ThemeProviderProps) => {
  // Light is the default; the system appearance is intentionally ignored.
  // Users switch with toggleTheme() (e.g. Profile & settings > Dark mode).
  const [theme, setTheme] = useState<AppThemeTypes>(LightTheme);

  // Nothing is drawn until the saved mode is read (a few ms): a dark-mode phone never flashes light.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    loadPending<string>(THEME_KEY)
      .then(mode => mode === 'dark' && setTheme(DarkTheme))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev: AppThemeTypes) => {
      const next = prev.mode === 'light' ? DarkTheme : LightTheme;
      keepPending(THEME_KEY, next.mode).catch(() => {});
      return next;
    });
  }, []);

  // Without this, a brand-new object is created on every ThemeProvider
  // render, which forces every single screen/component in the app
  // (all of them call useTheme()) to re-render even when the theme
  // itself hasn't changed.
  const value = useMemo(
    () => ({ theme, toggleTheme }),
    [theme, toggleTheme],
  );

  if (!ready) return null;
  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

// Custom hook (safe usage)
export const useTheme = (): ThemeContextProps => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};
