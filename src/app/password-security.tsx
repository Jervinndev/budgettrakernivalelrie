import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PoppinsText as Text } from '@/components/poppins-text';
import { useAppTheme } from '@/hooks/use-app-theme';
import { changeLocalPassword } from '@/lib/local-database';

export default function PasswordSecurityScreen() {
  const { colors } = useAppTheme();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const savePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Missing information', 'Complete all password fields.');
      return;
    }
    if (newPassword.length < 8) {
      Alert.alert('Password too short', 'Use a password with at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Passwords do not match', 'Check the new password and confirmation.');
      return;
    }

    setIsSaving(true);
    try {
      const changed = await changeLocalPassword(currentPassword, newPassword);
      if (!changed) {
        Alert.alert('Current password is incorrect', 'Enter your current password and try again.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Password updated', 'Your password has been changed.');
    } catch (error) {
      Alert.alert(
        'Unable to change password',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const fieldStyle = [
    styles.input,
    { backgroundColor: colors.input, borderColor: colors.border, color: colors.text },
  ];

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back to settings"
              onPress={() => router.back()}
              style={styles.backButton}
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </Pressable>
            <Text style={[styles.title, { color: colors.text }]}>Password Security</Text>
          </View>
          <Text style={[styles.description, { color: colors.secondaryText }]}>
            Confirm your current password, then choose a new one with at least 8 characters.
          </Text>
          <View style={[styles.form, { backgroundColor: colors.surface }]}>
            <Text style={[styles.label, { color: colors.text }]}>Current password</Text>
            <TextInput
              autoCapitalize="none"
              onChangeText={setCurrentPassword}
              placeholder="Enter current password"
              placeholderTextColor={colors.subtleText}
              secureTextEntry
              style={fieldStyle}
              value={currentPassword}
            />
            <Text style={[styles.label, { color: colors.text }]}>New password</Text>
            <TextInput
              autoCapitalize="none"
              onChangeText={setNewPassword}
              placeholder="At least 8 characters"
              placeholderTextColor={colors.subtleText}
              secureTextEntry
              style={fieldStyle}
              value={newPassword}
            />
            <Text style={[styles.label, { color: colors.text }]}>Confirm new password</Text>
            <TextInput
              autoCapitalize="none"
              onChangeText={setConfirmPassword}
              onSubmitEditing={() => void savePassword()}
              placeholder="Re-enter new password"
              placeholderTextColor={colors.subtleText}
              returnKeyType="done"
              secureTextEntry
              style={fieldStyle}
              value={confirmPassword}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ busy: isSaving, disabled: isSaving }}
              disabled={isSaving}
              onPress={() => void savePassword()}
              style={[
                styles.submitButton,
                { backgroundColor: colors.accent },
                isSaving && styles.disabled,
              ]}
            >
              <Text style={styles.submitText}>
                {isSaving ? 'UPDATING...' : 'UPDATE PASSWORD'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  container: {
    padding: 18,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: 14,
    minHeight: 44,
  },
  backButton: {
    alignItems: 'center',
    height: 36,
    justifyContent: 'center',
    marginRight: 10,
    width: 36,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  description: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 18,
  },
  form: {
    borderRadius: 16,
    padding: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 7,
    marginTop: 13,
  },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    minHeight: 48,
    paddingHorizontal: 12,
    fontFamily: 'Poppins_400Regular',
  },
  submitButton: {
    alignItems: 'center',
    borderRadius: 10,
    justifyContent: 'center',
    marginTop: 22,
    minHeight: 48,
  },
  submitText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.6,
  },
});
