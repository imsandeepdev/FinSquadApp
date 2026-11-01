import React, {
  createContext,
  useContext,
  useCallback,
  useMemo,
  useState,
  ReactNode,
} from 'react';
import { DarkTheme } from '../../res/colors/DarkTheme';
import { LightTheme } from '../../res/colors/LightTheme';
import { AppThemeTypes } from '../../res/colors/theme.types';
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

  const toggleTheme = useCallback(() => {
    setTheme((prev: AppThemeTypes) =>
      prev.mode === 'light' ? DarkTheme : LightTheme
    );
  }, []);

  // Without this, a brand-new object is created on every ThemeProvider
  // render, which forces every single screen/component in the app
  // (all of them call useTheme()) to re-render even when the theme
  // itself hasn't changed.
  const value = useMemo(
    () => ({ theme, toggleTheme }),
    [theme, toggleTheme],
  );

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
