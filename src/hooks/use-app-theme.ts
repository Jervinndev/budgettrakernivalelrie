import { createContext, createElement, useContext, useEffect, useState } from 'react';
import { Alert, useColorScheme } from 'react-native';
import {
  getAppearancePreferences,
  subscribeToAppData,
} from '@/lib/local-database';
import {
  accentThemes,
  backgroundThemes,
  darkColors,
  lightColors,
  defaultAppearancePreferences,
  surfaceThemes,
  type AppearancePreferences,
} from '@/lib/theme';

const AppearancePreferencesContext = createContext<AppearancePreferences | null>(null);

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const [preferences, setPreferences] = useState<AppearancePreferences>(
    defaultAppearancePreferences,
  );

  useEffect(() => {
    let active = true;
    let requestId = 0;

    const refresh = async () => {
      const currentRequest = ++requestId;
      try {
        const preference = await getAppearancePreferences();
        if (active && currentRequest === requestId) {
          setPreferences(preference);
        }
      } catch (error) {
        if (active && currentRequest === requestId) {
          Alert.alert(
            'Unable to load appearance settings',
            error instanceof Error ? error.message : 'Please try again.',
          );
        }
      }
    };

    void refresh();
    const unsubscribe = subscribeToAppData(() => void refresh());
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return createElement(AppearancePreferencesContext.Provider, {
    value: preferences,
  }, children);
}

export function useAppTheme() {
  const preferences = useContext(AppearancePreferencesContext);
  const isDark = useColorScheme() === 'dark';
  if (preferences === null) {
    throw new Error('useAppTheme must be used within AppThemeProvider.');
  }

  const selectedBackground = backgroundThemes.find(
    ({ id }) => id === preferences.backgroundTheme,
  );
  const selectedAccent = accentThemes.find(({ id }) => id === preferences.accentTheme);
  const selectedSurface = surfaceThemes.find(({ id }) => id === preferences.surfaceTheme);
  const accent = selectedAccent?.color ?? lightColors.accent;
  const accentSoft = `${accent}1a`;
  const baseColors = isDark ? darkColors : lightColors;

  return {
    isDark,
    colors: {
      ...baseColors,
      background: isDark
        ? darkColors.background
        : selectedBackground?.color ?? lightColors.background,
      surface: isDark ? darkColors.surface : selectedSurface?.color ?? lightColors.surface,
      input: isDark ? darkColors.input : selectedSurface?.color ?? lightColors.input,
      accent,
      accentSoft,
      softSurface: accentSoft,
    },
  };
}
