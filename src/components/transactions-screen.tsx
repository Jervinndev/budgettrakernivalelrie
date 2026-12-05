import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PoppinsText as Text } from '@/components/poppins-text';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  getEntries,
  subscribeToEntries,
  type EntryFilter,
  type StoredEntry,
} from '@/lib/local-database';

type Filter = 'All' | 'Expenses' | 'Budget' | 'Contribution';

const filters: Filter[] = ['All', 'Expenses', 'Budget', 'Contribution'];

function getEntryAppearance(kind: StoredEntry['kind'], accent: string) {
  if (kind === 'budget') {
    return { icon: 'pie-chart-outline' as const, color: '#8177ff', label: 'Budget' };
  }
  if (kind === 'contribution') {
    return { icon: 'gift-outline' as const, color: '#ff8059', label: 'Contribution' };
  }
  return { icon: 'cart-outline' as const, color: accent, label: 'Expense' };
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

function getLocalDateKey(value: string) {
  const date = new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatGroupDate(dateKey: string) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const dateLabel = date.toLocaleDateString('en-PH', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  if (
    date.getFullYear() === today.getFullYear()
    && date.getMonth() === today.getMonth()
    && date.getDate() === today.getDate()
  ) {
    return `Today, ${dateLabel}`;
  }
  if (
    date.getFullYear() === yesterday.getFullYear()
    && date.getMonth() === yesterday.getMonth()
    && date.getDate() === yesterday.getDate()
  ) {
    return `Yesterday, ${dateLabel}`;
  }
  return date.toLocaleDateString('en-PH', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function getCategoryIcon(category: string) {
  switch (category.toLowerCase()) {
    case 'food':
      return 'fast-food-outline' as const;
    case 'grocery':
      return 'cart-outline' as const;
    case 'transportation':
      return 'bus-outline' as const;
    case 'bills':
      return 'receipt-outline' as const;
    default:
      return 'ellipsis-horizontal-circle-outline' as const;
  }
}

export function TransactionsScreen() {
  const { colors } = useAppTheme();
  const accent = colors.accent;
  const [activeFilter, setActiveFilter] = useState<Filter>('Expenses');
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

  const expenseGroups = useMemo(() => {
    const groups = new Map<string, {
      date: string;
      entries: StoredEntry[];
      total: number;
      categories: Map<string, { amount: number; count: number }>;
    }>();

    entries.forEach((entry) => {
      const date = getLocalDateKey(entry.createdAt);
      let group = groups.get(date);
      if (!group) {
        group = { date, entries: [], total: 0, categories: new Map() };
        groups.set(date, group);
      }

      const category = entry.category || 'Other';
      const categoryTotal = group.categories.get(category) ?? { amount: 0, count: 0 };
      categoryTotal.amount += entry.amount;
      categoryTotal.count += 1;
      group.categories.set(category, categoryTotal);
      group.entries.push(entry);
      group.total += entry.amount;
    });

    return Array.from(groups.values());
  }, [entries]);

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
                  { backgroundColor: selected ? accent : colors.surface },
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
            <Ionicons name="receipt-outline" size={30} color={accent} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {activeFilter === 'Expenses' ? 'No expenses yet' : 'No entries yet'}
            </Text>
            <Text style={[styles.emptyMessage, { color: colors.secondaryText }]}>
              {activeFilter === 'Expenses'
                ? 'Tap + to add an expense.'
                : 'Tap + to add an expense, budget, or contribution.'}
            </Text>
          </View>
        ) : activeFilter === 'Expenses' ? (
          expenseGroups.map((group) => (
            <Pressable
              key={group.date}
              accessibilityLabel={`${formatGroupDate(group.date)}, ${group.entries.length} expenses totaling ${formatAmount(group.total, 'expense')}`}
              accessibilityRole="button"
              onPress={() => router.push({
                pathname: '/expense-details',
                params: { date: group.date },
              })}
              style={[styles.dayCard, { backgroundColor: colors.surface }]}
            >
              <View style={styles.dayHeader}>
                <View style={styles.dayHeadingCopy}>
                  <Text style={[styles.dayTitle, { color: colors.text }]}>
                    {formatGroupDate(group.date)}
                  </Text>
                  <Text style={[styles.dayCount, { color: colors.secondaryText }]}>
                    {group.entries.length} {group.entries.length === 1 ? 'expense' : 'expenses'}
                  </Text>
                </View>
                <View style={styles.dayTotalWrap}>
                  <Text style={[styles.dayTotal, { color: accent }]}>
                    {formatAmount(group.total, 'expense')}
                  </Text>
                  <Ionicons name="chevron-forward" size={18} color={colors.secondaryText} />
                </View>
              </View>
              <View style={[styles.dayDivider, { backgroundColor: colors.border }]} />
              {Array.from(group.categories, ([category, categoryTotal]) => (
                <View key={category} style={styles.categorySummaryRow}>
                  <View
                    style={[
                      styles.categoryIcon,
                      { backgroundColor: colors.accentSoft },
                    ]}
                  >
                    <Ionicons
                      name={getCategoryIcon(category)}
                      size={17}
                      color={accent}
                    />
                  </View>
                  <View style={styles.categorySummaryInfo}>
                    <Text style={[styles.categorySummaryName, { color: colors.text }]}>
                      {category}
                    </Text>
                    <Text style={[styles.categorySummaryCount, { color: colors.secondaryText }]}>
                      {categoryTotal.count} {categoryTotal.count === 1 ? 'purchase' : 'purchases'}
                    </Text>
                  </View>
                  <Text style={[styles.categorySummaryAmount, { color: colors.text }]}>
                    {formatAmount(categoryTotal.amount, 'expense')}
                  </Text>
                </View>
              ))}
              <View style={styles.dayFooter}>
                <Text style={[styles.dayFooterText, { color: accent }]}>
                  View all purchases
                </Text>
                <Ionicons name="arrow-forward" size={14} color={accent} />
              </View>
            </Pressable>
          ))
        ) : (
          entries.map((entry) => {
            const appearance = getEntryAppearance(entry.kind, accent);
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
    paddingBottom: 80,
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
  dayCard: {
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 12,
    marginTop: 8,
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
  },
  dayHeadingCopy: {
    flex: 1,
  },
  dayTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  dayCount: {
    fontSize: 10,
    marginTop: 3,
  },
  dayTotalWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dayTotal: {
    fontSize: 14,
    fontWeight: '900',
  },
  dayDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 9,
  },
  categorySummaryRow: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
  },
  categorySummaryInfo: {
    flex: 1,
    marginLeft: 9,
  },
  categorySummaryName: {
    fontSize: 11,
    fontWeight: '700',
  },
  categorySummaryCount: {
    fontSize: 9,
    marginTop: 2,
  },
  categorySummaryAmount: {
    fontSize: 11,
    fontWeight: '800',
  },
  dayFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    marginTop: 8,
  },
  dayFooterText: {
    fontSize: 10,
    fontWeight: '700',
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
