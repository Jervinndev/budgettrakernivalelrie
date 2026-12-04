import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { Alert, Appearance } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  getDarkModePreference,
  subscribeToAppData,
} from '@/lib/local-database';

export default function RootLayout() {
  useEffect(() => {
    let active = true;

    const applySavedTheme = async () => {
      try {
        const preference = await getDarkModePreference();
        if (active) {
          Appearance.setColorScheme(
            preference === null ? 'auto' : preference ? 'dark' : 'light',
          );
        }
      } catch (error) {
        if (active) {
          Alert.alert(
            'Unable to load appearance settings',
            error instanceof Error ? error.message : 'Please try again.',
          );
        }
      }
    };

    void applySavedTheme();
    const unsubscribe = subscribeToAppData(() => {
      void applySavedTheme();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return (
    <SafeAreaProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="about" />
        <Stack.Screen name="faq" />
        <Stack.Screen name="password-security" />
        <Stack.Screen name="delete-account" />
      </Stack>
    </SafeAreaProvider>
  );
}