import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getCurrentUser } from '@/lib/local-database';

type Destination = '/onboarding/start' | '/(tabs)/dashboard';

export default function IndexScreen() {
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
    <SafeAreaView style={styles.safeArea}>
      {errorMessage ? (
        <View style={styles.messageContainer}>
          <Text style={styles.title}>Could not start the app</Text>
          <Text style={styles.message}>{errorMessage}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setRetryCount((count) => count + 1)}
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <ActivityIndicator color="#ed4d85" size="large" />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f7f7f4',
    padding: 24,
  },
  messageContainer: {
    alignItems: 'center',
  },
  title: {
    color: '#17171c',
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  message: {
    color: '#77777d',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
  retryButton: {
    backgroundColor: '#ed4d85',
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
