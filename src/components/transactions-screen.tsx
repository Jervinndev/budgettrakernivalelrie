import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  getEntries,
  subscribeToEntries,
  type EntryFilter,
  type StoredEntry,
} from '@/lib/local-database';

type Filter = 'All' | 'Expenses' | 'Budget' | 'Contribution';

const filters: Filter[] = ['All', 'Expenses', 'Budget', 'Contribution'];

function getEntryAppearance(kind: StoredEntry['kind']) {
  if (kind === 'budget') {
    return { icon: 'pie-chart-outline' as const, color: '#8177ff', label: 'Budget' };
  }
  if (kind === 'contribution') {
    return { icon: 'gift-outline' as const, color: '#ff8059', label: 'Contribution' };
  }
  return { icon: 'cart-outline' as const, color: '#ed4d85', label: 'Expense' };
}

function formatAmount(amount: number, kind: StoredEntry['kind']) {
  const formatted = new Intl.NumberFormat('en-PH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${kind === 'expense' ? '-' : ''}₱${formatted}`;
}

function formatDate(createdAt: string) {
  return new Date(createdAt).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function TransactionsScreen() {
  const { colors } = useAppTheme();
  const [activeFilter, setActiveFilter] = useState<Filter>('All');
  const [entries, setEntries] = useState<StoredEntry[]>([]);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const filter: EntryFilter =
    activeFilter === 'All'
      ? 'all'
      : activeFilter === 'Expenses'
        ? 'expense'
        : activeFilter === 'Budget'
          ? 'budget'
          : 'contribution';

  useEffect(() => {
    let active = true;

    const refreshEntries = async () => {
      try {
        const storedEntries = await getEntries(filter);
        if (active) {
          setEntries(storedEntries);
          setErrorMessage('');
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Unable to load entries.',
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void refreshEntries();
    const unsubscribe = subscribeToEntries(() => {
      void refreshEntries();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [filter]);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        <Text style={[styles.title, { color: colors.text }]}>Your Expenses</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {filters.map((item) => {
            const selected = activeFilter === item;
            return (
              <Pressable
                key={item}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  setIsLoading(true);
                  setActiveFilter(item);
                }}
                style={[
                  styles.filterButton,
                  { backgroundColor: selected ? '#ed4d85' : colors.surface },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: selected ? '#fff' : colors.text },
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {errorMessage ? (
          <Text style={[styles.statusMessage, { color: colors.secondaryText }]}>
            {errorMessage}
          </Text>
        ) : isLoading ? (
          <Text style={[styles.statusMessage, { color: colors.secondaryText }]}>
            Loading entries...
          </Text>
        ) : entries.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: colors.surface }]}>
            <Ionicons name="receipt-outline" size={30} color="#ed4d85" />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No entries yet</Text>
            <Text style={[styles.emptyMessage, { color: colors.secondaryText }]}>
              Tap + to add an expense, budget, or contribution.
            </Text>
          </View>
        ) : (
          entries.map((entry) => {
            const appearance = getEntryAppearance(entry.kind);
            return (
              <View
                key={entry.id}
                style={[styles.entryRow, { backgroundColor: colors.surface }]}
              >
                <View style={[styles.categoryIcon, { backgroundColor: `${appearance.color}1A` }]}>
                  <Ionicons name={appearance.icon} size={21} color={appearance.color} />
                </View>
                <View style={styles.entryInfo}>
                  <Text style={[styles.entryName, { color: colors.text }]}>
                    {entry.label}
                  </Text>
                  <Text style={[styles.entryMeta, { color: colors.secondaryText }]}>
                    {entry.category || appearance.label} · {formatDate(entry.createdAt)}
                  </Text>
                </View>
                <Text style={[styles.amount, { color: appearance.color }]}>
                  {formatAmount(entry.amount, entry.kind)}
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
    paddingBottom: 112,
  },
  title: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '900',
    marginBottom: 12,
  },
  filters: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 10,
  },
  filterButton: {
    minHeight: 30,
    paddingHorizontal: 14,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusMessage: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 28,
  },
  emptyState: {
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 20,
    paddingVertical: 28,
    marginTop: 12,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 10,
  },
  emptyMessage: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 5,
  },
  entryRow: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 10,
    marginTop: 6,
  },
  categoryIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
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
  amount: {
    fontSize: 14,
    fontWeight: '900',
  },
});
