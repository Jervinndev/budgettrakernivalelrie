import { router } from 'expo-router';

import { AuthScreen } from '@/components/auth-screen';

export default function RegisterScreen() {
  return (
    <AuthScreen
      mode="register"
      onSwitch={() => router.push('/auth/login')}
      onAuthenticated={() => router.replace('/(tabs)/dashboard')}
    />
  );
}
