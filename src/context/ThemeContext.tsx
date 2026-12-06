import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import * as SystemUI from 'expo-system-ui';
import { ThemeMode, UserPreferences } from '@/types';
import { AppTheme, APP_THEMES, getAppTheme } from '@/constants/themes';
import {
  DEFAULT_PREFERENCES,
  loadPreferences,
  savePreferences,
  subscribePreferences,
} from '@/services/preferencesService';

interface ThemeContextValue {
  theme: AppTheme;
  themeMode: ThemeMode;
  preferences: UserPreferences;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  updateAppPreferences: (updates: Partial<UserPreferences>) => Promise<UserPreferences>;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: APP_THEMES.midnight,
  themeMode: 'midnight',
  preferences: DEFAULT_PREFERENCES,
  setThemeMode: async () => {},
  updateAppPreferences: async () => DEFAULT_PREFERENCES,
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);

  useEffect(() => {
    let isMounted = true;
    loadPreferences()
      .then((loaded) => {
        if (isMounted) setPreferences(loaded);
      })
      .catch(() => {});

    const unsubscribe = subscribePreferences((updated) => {
      if (isMounted) setPreferences(updated);
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const theme = useMemo(() => getAppTheme(preferences.themeMode), [preferences.themeMode]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.bg.background).catch(() => {});
  }, [theme.bg.background]);

  const setThemeMode = useCallback(async (mode: ThemeMode) => {
    const updated = await savePreferences({ themeMode: mode });
    setPreferences(updated);
  }, []);

  const updateAppPreferences = useCallback(async (updates: Partial<UserPreferences>) => {
    const updated = await savePreferences(updates);
    setPreferences(updated);
    return updated;
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      themeMode: theme.id,
      preferences,
      setThemeMode,
      updateAppPreferences,
    }),
    [theme, preferences, setThemeMode, updateAppPreferences]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useAppTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

