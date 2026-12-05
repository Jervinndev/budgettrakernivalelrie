export type AppColors = {
  background: string;
  surface: string;
  text: string;
  secondaryText: string;
  subtleText: string;
  border: string;
  softSurface: string;
  input: string;
  accent: string;
  accentSoft: string;
};

export const backgroundThemes = [
  { id: 'default', label: 'Default', color: '#f7f7f4' },
  { id: 'rose', label: 'Rose', color: '#fff0f5' },
  { id: 'lavender', label: 'Lavender', color: '#f3f0ff' },
  { id: 'blue', label: 'Blue', color: '#eef5ff' },
  { id: 'mint', label: 'Mint', color: '#edf8f0' },
  { id: 'peach', label: 'Peach', color: '#fff3e8' },
  { id: 'sand', label: 'Sand', color: '#f7f1e5' },
] as const;

export type BackgroundTheme = (typeof backgroundThemes)[number]['id'];

export const accentThemes = [
  { id: 'pink', label: 'Pink', color: '#ed4d85' },
  { id: 'blue', label: 'Blue', color: '#2563eb' },
  { id: 'purple', label: 'Purple', color: '#6d28d9' },
  { id: 'teal', label: 'Teal', color: '#0f766e' },
  { id: 'green', label: 'Green', color: '#15803d' },
  { id: 'orange', label: 'Orange', color: '#c2410c' },
  { id: 'red', label: 'Red', color: '#dc2626' },
    { id: 'yellow', label: 'yellow', color: '#d8d802' },

] as const;

export type AccentTheme = (typeof accentThemes)[number]['id'];

export const surfaceThemes = [
  { id: 'white', label: 'White', color: '#ffffff' },
  { id: 'cloud', label: 'Cloud', color: '#eef5ff' },
  { id: 'mint', label: 'Mint', color: '#edf8f0' },
  { id: 'lavender', label: 'Lavender', color: '#f3f0ff' },
  { id: 'rose', label: 'Rose', color: '#fff0f5' },
  { id: 'sand', label: 'Sand', color: '#f7f1e5' },
] as const;

export type SurfaceTheme = (typeof surfaceThemes)[number]['id'];

export type AppearancePreferences = {
  backgroundTheme: BackgroundTheme;
  accentTheme: AccentTheme;
  surfaceTheme: SurfaceTheme;
};

export const defaultAppearancePreferences: AppearancePreferences = {
  backgroundTheme: 'default',
  accentTheme: 'pink',
  surfaceTheme: 'white',
};

export const lightColors: AppColors = {
  background: '#f7f7f4',
  surface: '#ffffff',
  text: '#17171c',
  secondaryText: '#77777d',
  subtleText: '#9a9297',
  border: '#ececef',
  softSurface: '#fffafd',
  input: '#ffffff',
  accent: '#ed4d85',
  accentSoft: '#ed4d851a',
};

export const darkColors: AppColors = {
  background: '#111116',
  surface: '#1d1d24',
  text: '#f4f4f6',
  secondaryText: '#b7b7c1',
  subtleText: '#91919c',
  border: '#2d2d36',
  softSurface: '#25252d',
  input: '#24242c',
  accent: '#ed4d85',
  accentSoft: '#ed4d851a',
};
