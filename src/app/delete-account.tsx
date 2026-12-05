import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PoppinsText as Text } from '@/components/poppins-text';
import { useAppTheme } from '@/hooks/use-app-theme';
import { deleteLocalAccount } from '@/lib/local-database';

export default function DeleteAccountScreen() {
  const { colors } = useAppTheme();
  const [password, setPassword] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const deleteAccount = async () => {
    if (!confirmed || !password) return;
    setIsDeleting(true);
    try {
      const deleted = await deleteLocalAccount(password);
      if (!deleted) {
        Alert.alert('Password is incorrect', 'Enter your current password to continue.');
        return;
      }
      router.replace('/auth/login');
    } catch (error) {
      Alert.alert(
        'Unable to delete account',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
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
          <Text style={[styles.title, { color: colors.text }]}>Delete Account</Text>
        </View>

        <View style={[styles.warningCard, { backgroundColor: colors.surface }]}>
          <View style={styles.warningIcon}>
            <Ionicons name="warning-outline" size={24} color="#d83e55" />
          </View>
          <Text style={[styles.warningTitle, { color: colors.text }]}>
            This action is permanent
          </Text>
          <Text style={[styles.body, { color: colors.secondaryText }]}>
            Deleting your account permanently removes your profile, expenses, budget,
            contributions, and notifications from this device.
          </Text>
        </View>

        <View style={[styles.form, { backgroundColor: colors.surface }]}>
          <Text style={[styles.label, { color: colors.text }]}>
            Confirm with your current password
          </Text>
          <TextInput
            autoCapitalize="none"
            onChangeText={setPassword}
            placeholder="Current password"
            placeholderTextColor={colors.subtleText}
            secureTextEntry
            style={[
              styles.input,
              { backgroundColor: colors.input, borderColor: colors.border, color: colors.text },
            ]}
            value={password}
          />
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: confirmed }}
            onPress={() => setConfirmed((value) => !value)}
            style={styles.confirmRow}
          >
            <View
              style={[
                styles.checkbox,
                { borderColor: confirmed ? '#d83e55' : colors.border },
                confirmed && styles.checkedBox,
              ]}
            >
              {confirmed && <Ionicons name="checkmark" size={14} color="#ffffff" />}
            </View>
            <Text style={[styles.confirmText, { color: colors.secondaryText }]}>
              I understand this will permanently delete my account and data.
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{
              busy: isDeleting,
              disabled: isDeleting || !confirmed || !password,
            }}
            disabled={isDeleting || !confirmed || !password}
            onPress={() => void deleteAccount()}
            style={[
              styles.deleteButton,
              (!confirmed || !password || isDeleting) && styles.disabled,
            ]}
          >
            <Text style={styles.deleteText}>
              {isDeleting ? 'DELETING...' : 'DELETE ACCOUNT'}
            </Text>
          </Pressable>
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
    padding: 18,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: 18,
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
  warningCard: {
    alignItems: 'center',
    borderRadius: 16,
    marginBottom: 14,
    padding: 18,
  },
  warningIcon: {
    alignItems: 'center',
    backgroundColor: '#fff0f1',
    borderRadius: 24,
    height: 48,
    justifyContent: 'center',
    marginBottom: 12,
    width: 48,
  },
  warningTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 7,
  },
  body: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  form: {
    borderRadius: 16,
    padding: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    minHeight: 48,
    paddingHorizontal: 12,
    fontFamily: 'Poppins_400Regular',
  },
  confirmRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  checkbox: {
    alignItems: 'center',
    borderRadius: 5,
    borderWidth: 1,
    height: 21,
    justifyContent: 'center',
    width: 21,
  },
  checkedBox: {
    backgroundColor: '#d83e55',
  },
  confirmText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
  },
  deleteButton: {
    alignItems: 'center',
    backgroundColor: '#d83e55',
    borderRadius: 10,
    justifyContent: 'center',
    marginTop: 20,
    minHeight: 48,
  },
  deleteText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.45,
  },
});
