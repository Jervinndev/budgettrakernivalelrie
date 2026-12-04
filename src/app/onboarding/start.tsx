import { router } from 'expo-router';

import { OnboardingScreen } from '@/components/onboarding-screen';

export default function WelcomeScreen() {
  return (
    <OnboardingScreen
      page={1}
      onNext={() => router.push('/onboarding/two')}
    />
  );
}
