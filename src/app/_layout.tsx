import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { Alert, Appearance } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  getDarkModePreference,
  subscribeToAppData,
} from '@/lib/local-database';
import { AppThemeProvider } from '@/hooks/use-app-theme';
import { poppinsFontAssets } from '@/components/poppins-text';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(poppinsFontAssets);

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

  useEffect(() => {
    if (fontError) {
      Alert.alert(
        'Unable to load Poppins font',
        fontError instanceof Error ? fontError.message : 'The app will use the default font.',
      );
    }
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync();
    }
  }, [fontError, fontsLoaded]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <AppThemeProvider>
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
          <Stack.Screen name="expense-details" />
        </Stack>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}