import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PoppinsText as Text } from '@/components/poppins-text';
import { useAppTheme } from '@/hooks/use-app-theme';
import { getCurrentUser } from '@/lib/local-database';

type Destination = '/onboarding/start' | '/(tabs)/dashboard';

export default function IndexScreen() {
  const { colors } = useAppTheme();
  const [destination, setDestination] = useState<Destination | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((user) => {
        if (active) {
          setErrorMessage('');
          setDestination(user ? '/(tabs)/dashboard' : '/onboarding/start');
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Unable to open the local database.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, [retryCount]);

  if (destination) {
    return <Redirect href={destination} />;
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      {errorMessage ? (
        <View style={styles.messageContainer}>
          <Text style={[styles.title, { color: colors.text }]}>Could not start the app</Text>
          <Text style={[styles.message, { color: colors.secondaryText }]}>
            {errorMessage}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setRetryCount((count) => count + 1)}
            style={[styles.retryButton, { backgroundColor: colors.accent }]}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <ActivityIndicator color={colors.accent} size="large" />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  messageContainer: {
    alignItems: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  message: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
  retryButton: {
    borderRadius: 9,
    paddingHorizontal: 20,
    paddingVertical: 11,
    marginTop: 18,
  },
  retryText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
});
