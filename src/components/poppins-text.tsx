import { Text as NativeText, StyleSheet, type TextProps } from 'react-native';
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_800ExtraBold,
  Poppins_900Black,
} from '@expo-google-fonts/poppins';

export const poppinsFontAssets = {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_800ExtraBold,
  Poppins_900Black,
};

const fontFamilies: Record<string, string> = {
  normal: 'Poppins_400Regular',
  bold: 'Poppins_700Bold',
  '400': 'Poppins_400Regular',
  '500': 'Poppins_500Medium',
  '600': 'Poppins_600SemiBold',
  '700': 'Poppins_700Bold',
  '800': 'Poppins_800ExtraBold',
  '900': 'Poppins_900Black',
};

export function PoppinsText({ style, ...props }: TextProps) {
  const weight = String(StyleSheet.flatten(style)?.fontWeight ?? '400');
  return (
    <NativeText
      {...props}
      style={[
        { fontFamily: fontFamilies[weight] ?? fontFamilies['400'] },
        style,
      ]}
    />
  );
}
