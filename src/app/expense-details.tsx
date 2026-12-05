import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PoppinsText as Text } from '@/components/poppins-text';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  getExpensesOnDate,
  subscribeToEntries,
  type StoredEntry,
} from '@/lib/local-database';

function getCategoryAppearance(category: string | null, accent: string) {
  switch (category?.toLowerCase()) {
    case 'food':
      return { icon: 'fast-food-outline' as const, color: '#ff8559' };
    case 'grocery':
      return { icon: 'cart-outline' as const, color: accent };
    case 'transportation':
      return { icon: 'bus-outline' as const, color: '#6383ed' };
    case 'bills':
      return { icon: 'receipt-outline' as const, color: '#897bff' };
    default:
      return { icon: 'ellipsis-horizontal-circle-outline' as const, color: '#897bff' };
  }
}

function formatCurrency(value: number) {
  return `₱${new Intl.NumberFormat('en-PH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value)}`;
}

function formatFullDate(dateKey: string) {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-PH', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatTime(createdAt: string) {
  return new Date(createdAt).toLocaleTimeString('en-PH', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function ExpenseDetailsScreen() {
  const { colors } = useAppTheme();
  const accent = colors.accent;
  const { date } = useLocalSearchParams<{ date?: string }>();
  const [entries, setEntries] = useState<StoredEntry[]>([]);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const total = entries.reduce((sum, entry) => sum + entry.amount, 0);

  useEffect(() => {
    let active = true;

    const refresh = async () => {
      if (!date) {
        setErrorMessage('The expense date is missing.');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const expenses = await getExpensesOnDate(date);
        if (active) {
          setEntries(expenses);
          setErrorMessage('');
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Unable to load daily expenses.',
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void refresh();
    const unsubscribe = subscribeToEntries(() => void refresh());
    return () => {
      active = false;
      unsubscribe();
    };
  }, [date]);

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityLabel="Back to expenses"
            accessibilityRole="button"
            onPress={() => router.back()}
            style={[styles.backButton, { backgroundColor: colors.surface }]}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={[styles.title, { color: colors.text }]}>Daily expenses</Text>
            <Text style={[styles.date, { color: colors.secondaryText }]}>
              {date ? formatFullDate(date) : ''}
            </Text>
          </View>
        </View>

        {!isLoading && !errorMessage && entries.length > 0 && (
          <View style={[styles.summaryCard, { backgroundColor: colors.surface }]}>
            <View>
              <Text style={[styles.summaryLabel, { color: colors.secondaryText }]}>
                TOTAL SPENT
              </Text>
              <Text style={[styles.summaryAmount, { color: accent }]}>
                {formatCurrency(total)}
              </Text>
            </View>
            <View style={[styles.countBadge, { backgroundColor: colors.accentSoft }]}>
              <Text style={[styles.countText, { color: accent }]}>
                {entries.length} {entries.length === 1 ? 'purchase' : 'purchases'}
              </Text>
            </View>
          </View>
        )}

        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          All purchases
        </Text>

        {isLoading ? (
          <Text style={[styles.statusMessage, { color: colors.secondaryText }]}>
            Loading expenses...
          </Text>
        ) : errorMessage ? (
          <Text style={[styles.statusMessage, { color: colors.secondaryText }]}>
            {errorMessage}
          </Text>
        ) : entries.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: colors.surface }]}>
            <Ionicons name="receipt-outline" size={28} color={accent} />
            <Text style={[styles.emptyText, { color: colors.secondaryText }]}>
              No expenses were recorded on this date.
            </Text>
          </View>
        ) : (
          entries.map((entry) => {
            const appearance = getCategoryAppearance(entry.category, accent);
            return (
              <View
                key={entry.id}
                style={[styles.entryCard, { backgroundColor: colors.surface }]}
              >
                <View
                  style={[
                    styles.categoryIcon,
                    { backgroundColor: `${appearance.color}1A` },
                  ]}
                >
                  <Ionicons name={appearance.icon} size={20} color={appearance.color} />
                </View>
                <View style={styles.entryInfo}>
                  <Text style={[styles.entryName, { color: colors.text }]}>
                    {entry.label}
                  </Text>
                  <Text style={[styles.entryMeta, { color: colors.secondaryText }]}>
                    {entry.category || 'Other'} · {formatTime(entry.createdAt)}
                  </Text>
                </View>
                <Text style={[styles.entryAmount, { color: accent }]}>
                  -{formatCurrency(entry.amount)}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  backButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 19,
    marginRight: 11,
  },
  headerCopy: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '900',
  },
  date: {
    fontSize: 11,
    marginTop: 3,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    paddingHorizontal: 15,
    paddingVertical: 16,
    marginBottom: 22,
  },
  summaryLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  summaryAmount: {
    fontSize: 24,
    fontWeight: '900',
    marginTop: 4,
  },
  countBadge: {
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  countText: {
    fontSize: 10,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 8,
  },
  statusMessage: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 24,
  },
  emptyState: {
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 26,
  },
  emptyText: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 9,
  },
  entryCard: {
    minHeight: 65,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 11,
    marginTop: 7,
  },
  categoryIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
  },
  entryInfo: {
    flex: 1,
    marginLeft: 10,
  },
  entryName: {
    fontSize: 12,
    fontWeight: '800',
  },
  entryMeta: {
    fontSize: 9,
    marginTop: 4,
  },
  entryAmount: {
    fontSize: 13,
    fontWeight: '900',
    marginLeft: 6,
  },
});
