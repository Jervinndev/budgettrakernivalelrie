import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Appearance,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PoppinsText as Text } from '@/components/poppins-text';
import {
  getAppearancePreferences,
  getCurrentUser,
  getDarkModePreference,
  logoutLocalAccount,
  setAccentThemePreference,
  setBackgroundThemePreference,
  setDarkModePreference,
  setSurfaceThemePreference,
  type CurrentUser,
} from '@/lib/local-database';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  accentThemes,
  backgroundThemes,
  defaultAppearancePreferences,
  surfaceThemes,
  type AccentTheme,
  type AppearancePreferences,
  type BackgroundTheme,
  type SurfaceTheme,
} from '@/lib/theme';

type SettingsRowProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  destructive?: boolean;
  last?: boolean;
  accessory?: ReactNode;
  textColor: string;
  onPress?: () => void;
};

function SettingsRow({
  icon,
  label,
  destructive = false,
  last = false,
  accessory,
  textColor,
  onPress,
}: SettingsRowProps) {
  const { colors } = useAppTheme();
  const color = destructive ? '#ff5b67' : textColor;

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={[
        styles.row,
        !last && styles.rowDivider,
        { borderBottomColor: colors.border },
      ]}
    >
      <Ionicons name={icon} size={19} color={color} />
      <Text style={[styles.rowLabel, { color }]}>
        {label}
      </Text>
      {accessory ?? (
        <Ionicons name="chevron-forward" size={18} color={color} />
      )}
    </Pressable>
  );
}

function ThemeColorPicker<Id extends string>({
  title,
  description,
  options,
  selectedId,
  onSelect,
  last = false,
}: {
  title: string;
  description: string;
  options: readonly { id: Id; label: string; color: string }[];
  selectedId: Id;
  onSelect: (id: Id) => void;
  last?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <View
      style={[
        styles.themePicker,
        !last && {
          borderBottomColor: colors.border,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
      ]}
    >
      <Text style={[styles.themePickerTitle, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.themePickerDescription, { color: colors.secondaryText }]}>
        {description}
      </Text>
      <View style={styles.themeOptions}>
        {options.map((option) => {
          const selected = selectedId === option.id;
          return (
            <Pressable
              key={option.id}
              accessibilityLabel={`${title}: ${option.label}`}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onSelect(option.id)}
              style={styles.themeOption}
            >
              <View
                style={[
                  styles.colorSwatch,
                  {
                    backgroundColor: option.color,
                    borderColor: selected ? colors.accent : colors.border,
                  },
                  selected && styles.selectedSwatch,
                ]}
              >
                {selected && (
                  <Ionicons
                    name="checkmark"
                    size={16}
                    color={option.id === 'white' ? '#17171c' : colors.text}
                  />
                )}
              </View>
              <Text style={[styles.themeOptionLabel, { color: colors.text }]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const { colors } = useAppTheme();
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [appearancePreferences, setAppearancePreferences] =
    useState<AppearancePreferences>(defaultAppearancePreferences);

  useEffect(() => {
    let active = true;
    Promise.all([
      getCurrentUser(),
      getDarkModePreference(),
      getAppearancePreferences(),
    ])
      .then(([user, preference, themePreferences]) => {
        if (active) {
          setCurrentUser(user);
          setIsDarkMode(preference ?? Appearance.getColorScheme() === 'dark');
          setAppearancePreferences(themePreferences);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          Alert.alert(
            'Unable to load account',
            error instanceof Error ? error.message : 'Please try again.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const toggleDarkMode = async (value: boolean) => {
    const previousValue = isDarkMode;
    setIsDarkMode(value);
    try {
      await setDarkModePreference(value);
      Appearance.setColorScheme(value ? 'dark' : 'light');
    } catch (error) {
      setIsDarkMode(previousValue);
      Alert.alert(
        'Unable to update appearance',
        error instanceof Error ? error.message : 'Please try again.',
      );
    }
  };

  const selectBackgroundTheme = async (value: BackgroundTheme) => {
    const previousValue = appearancePreferences;
    setAppearancePreferences({ ...previousValue, backgroundTheme: value });
    try {
      await setBackgroundThemePreference(value);
    } catch (error) {
      setAppearancePreferences(previousValue);
      Alert.alert(
        'Unable to update background color',
        error instanceof Error ? error.message : 'Please try again.',
      );
    }
  };

  const selectAccentTheme = async (value: AccentTheme) => {
    const previousValue = appearancePreferences;
    setAppearancePreferences({ ...previousValue, accentTheme: value });
    try {
      await setAccentThemePreference(value);
    } catch (error) {
      setAppearancePreferences(previousValue);
      Alert.alert(
        'Unable to update accent color',
        error instanceof Error ? error.message : 'Please try again.',
      );
    }
  };

  const selectSurfaceTheme = async (value: SurfaceTheme) => {
    const previousValue = appearancePreferences;
    setAppearancePreferences({ ...previousValue, surfaceTheme: value });
    try {
      await setSurfaceThemePreference(value);
    } catch (error) {
      setAppearancePreferences(previousValue);
      Alert.alert(
        'Unable to update card color',
        error instanceof Error ? error.message : 'Please try again.',
      );
    }
  };

  const logout = async () => {
    try {
      await logoutLocalAccount();
      router.replace('/auth/login');
    } catch (error) {
      Alert.alert(
        'Unable to log out',
        error instanceof Error ? error.message : 'Please try again.',
      );
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        <View style={styles.pageHeader}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to dashboard"
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>
          <Text style={[styles.pageTitle, { color: colors.text }]}>Settings</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open profile details"
          onPress={() => router.push('/profile')}
          style={[styles.profileCard, { backgroundColor: colors.surface }]}
        >
          <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
            <Ionicons name="person" size={21} color="#fff" />
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, { color: colors.text }]}>
              {currentUser?.name ?? 'Loading account...'}
            </Text>
            <Text style={[styles.profileRole, { color: colors.secondaryText }]}>
              {currentUser?.email ?? ''}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.secondaryText} />
        </Pressable>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Appearance</Text>
        <View style={[styles.settingsCard, { backgroundColor: colors.surface }]}>
          <ThemeColorPicker
            title="Page background"
            description="Choose a light background color for the app."
            options={backgroundThemes}
            selectedId={appearancePreferences.backgroundTheme}
            onSelect={(value) => void selectBackgroundTheme(value)}
          />
          <ThemeColorPicker
            title="Card and input color"
            description="Choose the color used for cards and fields in light mode."
            options={surfaceThemes}
            selectedId={appearancePreferences.surfaceTheme}
            onSelect={(value) => void selectSurfaceTheme(value)}
          />
          <ThemeColorPicker
            title="Accent color"
            description="Choose the color for buttons, highlights, and app accents."
            options={accentThemes}
            selectedId={appearancePreferences.accentTheme}
            onSelect={(value) => void selectAccentTheme(value)}
            last
          />
          <SettingsRow
            icon="moon-outline"
            label="Dark mode"
            last
            textColor={colors.text}
            accessory={
              <Switch
                accessibilityLabel="Dark mode"
                onValueChange={toggleDarkMode}
                thumbColor="#ffffff"
                trackColor={{ false: '#d8d8dd', true: colors.accent }}
                value={isDarkMode}
              />
            }
          />
        </View>

        <Text style={[styles.sectionTitle, styles.otherSettingsTitle, { color: colors.text }]}>
          Other Settings
        </Text>
        <View style={[styles.settingsCard, { backgroundColor: colors.surface }]}>
          <SettingsRow
            icon="person-outline"
            label="Profile Details"
            textColor={colors.text}
            onPress={() => router.push('/profile')}
          />
          <SettingsRow
            icon="key-outline"
            label="Password Security"
            textColor={colors.text}
            onPress={() => router.push('/password-security')}
          />
        </View>

        <View
          style={[
            styles.settingsCard,
            styles.secondaryCard,
            { backgroundColor: colors.surface },
          ]}
        >
          <SettingsRow
            icon="information-circle-outline"
            label="About Application"
            textColor={colors.text}
            onPress={() => router.push('/about')}
          />
          <SettingsRow
            icon="menu-outline"
            label="FAQ"
            textColor={colors.text}
            onPress={() => router.push('/faq')}
          />
          <SettingsRow
            icon="trash-outline"
            label="Delete Account"
            destructive
            last
            textColor={colors.text}
            onPress={() => router.push('/delete-account')}
          />
          <SettingsRow
            icon="log-out-outline"
            label="Logout"
            destructive
            last
            textColor={colors.text}
            onPress={logout}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 12,
    paddingTop: 16,
    paddingBottom: 112,
  },
  pageHeader: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  backButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    marginRight: 10,
  },
  pageTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  profileCard: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 11,
    marginBottom: 24,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: {
    flex: 1,
    marginLeft: 10,
  },
  profileName: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
  },
  profileRole: {
    fontSize: 11,
    lineHeight: 15,
  },
  sectionTitle: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 8,
    marginLeft: 2,
  },
  otherSettingsTitle: {
    marginTop: 24,
  },
  themePicker: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 14,
  },
  themePickerTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  themePickerDescription: {
    marginTop: 3,
    fontSize: 11,
  },
  themeOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
    gap: 12,
  },
  themeOption: {
    width: 65,
    alignItems: 'center',
    gap: 5,
  },
  colorSwatch: {
    width: 34,
    height: 34,
    borderWidth: 1,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedSwatch: {
    borderWidth: 2,
  },
  themeOptionLabel: {
    fontSize: 10,
  },
  settingsCard: {
    overflow: 'hidden',
    borderRadius: 11,
  },
  secondaryCard: {
    marginTop: 30,
  },
  row: {
    minHeight: 49,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 10,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowLabel: {
    flex: 1,
    fontSize: 12,
  },
});
