import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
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
import { loginLocalAccount, registerLocalAccount } from '@/lib/local-database';

type AuthScreenProps = {
  mode: 'register' | 'login';
  onSwitch: () => void;
  onAuthenticated: () => void;
};

const socialProviders = [
  { name: 'Google', icon: 'logo-google' as const, color: '#4285f4' },
  { name: 'Github', icon: 'logo-github' as const, color: '#111111' },
  { name: 'Facebook', icon: 'logo-facebook' as const, color: '#1877f2' },
];

export function AuthScreen({ mode, onSwitch, onAuthenticated }: AuthScreenProps) {
  const { colors } = useAppTheme();
  const isRegister = mode === 'register';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const submit = async () => {
    setMessage('');
    if (isRegister && !name.trim()) {
      setMessage('Enter your name to continue.');
      return;
    }
    if (!email.trim() || !password) {
      setMessage('Enter your email and password to continue.');
      return;
    }
    if (!email.trim().includes('@')) {
      setMessage('Enter a valid email address.');
      return;
    }
    if (isRegister && password.length < 8) {
      setMessage('Use a password with at least 8 characters.');
      return;
    }

    setIsLoading(true);
    if (isRegister) {
      try {
        const result = await registerLocalAccount(name, email, password);
        if (result === 'email-exists') {
          setMessage('An account with this email already exists.');
          return;
        }
        if (result === 'password-too-long') {
          setMessage('Password must be 72 bytes or fewer.');
          return;
        }
        onAuthenticated();
      } catch (error) {
        setMessage(
          error instanceof Error ? error.message : 'Unable to create your account.',
        );
      } finally {
        setIsLoading(false);
      }
      return;
    }

    try {
      const authenticated = await loginLocalAccount(email, password);
      if (!authenticated) {
        setMessage('Email or password is incorrect.');
        return;
      }
      onAuthenticated();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Unable to log in right now.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.title, { color: colors.text }]}>
            {isRegister ? 'REGISTER NOW' : 'LOGIN NOW'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.secondaryText }]}>
            {isRegister
              ? 'Create account and start your tracking'
              : 'Login and start your tracking'}
          </Text>
          <View style={styles.form}>
            {isRegister && (
              <TextInput
                accessibilityLabel="Name"
                autoCapitalize="words"
                onChangeText={setName}
                placeholder="Name"
                placeholderTextColor="#9b9ba0"
                returnKeyType="next"
                style={[styles.input, { backgroundColor: colors.input, color: colors.text }]}
                value={name}
              />
            )}
            <TextInput
              accessibilityLabel="Email"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              onChangeText={setEmail}
              placeholder="Email"
              placeholderTextColor="#9b9ba0"
              returnKeyType="next"
              style={[styles.input, { backgroundColor: colors.input, color: colors.text }]}
              value={email}
            />
            <View style={[styles.passwordInput, { backgroundColor: colors.input }]}>
              <TextInput
                accessibilityLabel="Password"
                autoCapitalize="none"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor="#9b9ba0"
                returnKeyType="done"
                secureTextEntry={!passwordVisible}
                style={[styles.passwordTextInput, { color: colors.text }]}
                value={password}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'}
                onPress={() => setPasswordVisible((visible) => !visible)}
                hitSlop={10}
              >
                <Ionicons
                  name={passwordVisible ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color={colors.secondaryText}
                />
              </Pressable>
            </View>
          </View>

          {!!message && <Text style={[styles.message, { color: colors.accent }]}>{message}</Text>}

          <Pressable
            accessibilityRole="button"
            onPress={submit}
            style={({ pressed }) => [
              styles.submitButton,
              { backgroundColor: colors.accent },
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.submitButtonText}>
              {isRegister ? 'Create Account' : 'Log In'}
            </Text>
          </Pressable>

          <View style={styles.switchRow}>
            <Text style={[styles.switchText, { color: colors.secondaryText }]}>
              {isRegister ? 'Already have an account? ' : "Don't have an account? "}
            </Text>
            <Pressable accessibilityRole="button" onPress={onSwitch}>
              <Text style={[styles.switchLink, { color: colors.accent }]}>
                {isRegister ? 'Login here' : 'Register here'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.socialSection}>
            <Text style={[styles.socialTitle, { color: colors.secondaryText }]}>
              Or continue with
            </Text>
            {socialProviders.map((provider) => (
              <Pressable
                key={provider.name}
                accessibilityRole="button"
                onPress={() => Alert.alert('Not connected', `${provider.name} sign-in is not set up yet.`)}
                style={({ pressed }) => [
                  styles.socialButton,
                  { backgroundColor: colors.surface },
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons name={provider.icon} size={20} color={provider.color} />
                <Text style={[styles.socialButtonText, { color: colors.secondaryText }]}>
                  {isRegister ? 'Continue with' : 'Login with'} {provider.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {isLoading && (
        <View
          accessibilityViewIsModal
          style={styles.loadingOverlay}
        >
          <View style={[styles.loadingCard, { backgroundColor: colors.surface }]}>
            <View style={[styles.loaderIcon, { backgroundColor: colors.accentSoft }]}>
              <ActivityIndicator
                accessibilityLabel={isRegister ? 'Creating account' : 'Logging in'}
                color={colors.accent}
                size="large"
              />
            </View>
            <Text style={[styles.loadingTitle, { color: colors.text }]}>
              {isRegister ? 'Creating account' : 'Logging you in'}
            </Text>
            <Text style={[styles.loadingSubtitle, { color: colors.secondaryText }]}>
              Please wait a moment...
            </Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 54,
    paddingBottom: 24,
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '900',
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 21,
    marginTop: 7,
    maxWidth: 250,
  },
  form: {
    gap: 12,
    marginTop: 38,
  },
  input: {
    height: 50,
    borderRadius: 9,
    paddingHorizontal: 16,
    fontFamily: 'Poppins_400Regular',
    fontSize: 13,
  },
  passwordInput: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 9,
    paddingHorizontal: 16,
  },
  passwordTextInput: {
    flex: 1,
    height: '100%',
    fontFamily: 'Poppins_400Regular',
    fontSize: 13,
  },
  message: {
    fontSize: 12,
    marginTop: 8,
  },
  submitButton: {
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    marginTop: 14,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: 14,
  },
  switchText: {
    color: '#77777e',
    fontSize: 12,
  },
  switchLink: {
    fontSize: 12,
    fontWeight: '700',
  },
  socialSection: {
    marginTop: 42,
    gap: 10,
  },
  socialTitle: {
    color: '#85858c',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 4,
  },
  socialButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 9,
    paddingHorizontal: 18,
    gap: 14,
  },
  socialButtonText: {
    fontSize: 12,
  },
  pressed: {
    opacity: 0.82,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(23, 23, 28, 0.28)',
  },
  loadingCard: {
    width: 220,
    alignItems: 'center',
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  loaderIcon: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 29,
    marginBottom: 14,
  },
  loadingTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  loadingSubtitle: {
    fontSize: 11,
    marginTop: 5,
  },
});
