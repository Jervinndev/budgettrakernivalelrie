import { router } from 'expo-router';

import { OnboardingScreen } from '@/components/onboarding-screen';

export default function BudgetIntroScreen() {
  return (
    <OnboardingScreen
      page={3}
      onBack={() => router.back()}
      onNext={() => router.push('/auth/register')}
    />
  );
}
