import { router } from 'expo-router';

import { AuthScreen } from '@/components/auth-screen';

export default function LoginScreen() {
  return (
    <AuthScreen
      mode="login"
      onSwitch={() => router.push('/auth/register')}
      onAuthenticated={() => router.replace('/(tabs)/dashboard')}
    />
  );
}
