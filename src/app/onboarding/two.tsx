import { router } from 'expo-router';

import { OnboardingScreen } from '@/components/onboarding-screen';

export default function SpendingIntroScreen() {
  return (
    <OnboardingScreen
      page={2}
      onBack={() => router.back()}
      onNext={() => router.push('/onboarding/three')}
    />
  );
}
