import { useColorScheme } from 'react-native';
import { darkColors, lightColors } from '@/lib/theme';

export function useAppTheme() {
  const isDark = useColorScheme() === 'dark';
  return {
    isDark,
    colors: isDark ? darkColors : lightColors,
  };
}
