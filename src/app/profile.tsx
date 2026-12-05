import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PoppinsText as Text } from '@/components/poppins-text';
import { useAppTheme } from '@/hooks/use-app-theme';
import { getCurrentUser, type CurrentUser } from '@/lib/local-database';

export default function ProfileScreen() {
  const { colors } = useAppTheme();
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((user) => {
        if (active) {
          setCurrentUser(user);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Unable to load profile.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.pageHeader}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to settings"
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>
          <Text style={[styles.pageTitle, { color: colors.text }]}>Profile Details</Text>
        </View>
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={42} color="#fff" />
          </View>
          <Text style={[styles.name, { color: colors.text }]}>
            {errorMessage ? 'Profile unavailable' : currentUser?.name ?? 'Loading profile...'}
          </Text>
          {!!errorMessage && (
            <Text style={[styles.email, { color: colors.secondaryText }]}>
              {errorMessage}
            </Text>
          )}
          {!errorMessage && !!currentUser && (
            <Text style={[styles.email, { color: colors.secondaryText }]}>
              {currentUser.email}
            </Text>
          )}
        </View>

        {!!currentUser && (
          <View style={[styles.infoCard, { backgroundColor: colors.surface }]}>
            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, { color: colors.secondaryText }]}>
                Account
              </Text>
              <Text style={[styles.infoValue, { color: colors.text }]}>Personal</Text>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { padding: 20, paddingBottom: 40 },
  pageHeader: { minHeight: 44, flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  backButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, marginRight: 10 },
  pageTitle: { fontSize: 17, fontWeight: '800' },
  profileHeader: { alignItems: 'center', paddingVertical: 24 },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: '#6c63ff', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  name: { fontSize: 24, fontWeight: '700' },
  email: { fontSize: 15, marginTop: 4 },
  infoCard: { borderRadius: 18, paddingHorizontal: 18 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 18 },
  infoLabel: { fontSize: 15 },
  infoValue: { fontSize: 15, fontWeight: '600' },
});
