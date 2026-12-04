import { Ionicons } from '@expo/vector-icons';
import { BarChart, PieChart } from 'react-native-gifted-charts';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  getCurrentUser,
  getDashboardSummary,
  subscribeToAppData,
  type CurrentUser,
  type DashboardSummary,
  type StoredEntry,
} from '@/lib/local-database';

const accent = '#ed4d85';
const categoryAppearance: Record<
  string,
  { icon: keyof typeof Ionicons.glyphMap; color: string; background: string }
> = {
  bills: { icon: 'receipt-outline', color: '#897bff', background: '#efedff' },
  food: { icon: 'fast-food-outline', color: '#ff8559', background: '#fff0e9' },
  grocery: { icon: 'cart-outline', color: '#ed4d85', background: '#ffe8f2' },
  other: {
    icon: 'ellipsis-horizontal-circle-outline',
    color: '#897bff',
    background: '#efedff',
  },
  transportation: {
    icon: 'bus-outline',
    color: '#6383ed',
    background: '#eaf0ff',
  },
};

function formatCurrency(value: number) {
  return `₱${new Intl.NumberFormat('en-PH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value)}`;
}

function formatEntryDate(value: string) {
  return new Date(value).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getCategoryAppearance(entry: StoredEntry) {
  const category = (entry.category ?? entry.label).toLowerCase();
  return categoryAppearance[category] ?? categoryAppearance.other;
}

export default function DashboardScreen() {
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const weeklyChartWidth = Math.max(112, (width - 100) / 2);

  useEffect(() => {
    let active = true;

    const refresh = async () => {
      try {
        const [nextSummary, user] = await Promise.all([
          getDashboardSummary(),
          getCurrentUser(),
        ]);
        if (active) {
          setSummary(nextSummary);
          setCurrentUser(user);
          setErrorMessage('');
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Unable to load dashboard data.',
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void refresh();
    const unsubscribe = subscribeToAppData(() => void refresh());
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const currentHour = new Date().getHours();
  const greeting =
    currentHour < 12
      ? 'Hello! good morning'
      : currentHour < 18
        ? 'Hello! good afternoon'
        : 'Hello! good evening';
  const ringData = summary
    ? [
        {
          value: Math.max(summary.budgetUsagePercent, 0.1),
          color: accent,
        },
        {
          value: Math.max(100 - summary.budgetUsagePercent, 0.1),
          color: colors.border,
        },
      ]
    : [];
  const weekdayBars = summary?.weeklySpend ?? [];
  const weekdayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const cardStyle = [styles.card, { backgroundColor: colors.surface }];
  const mutedTextStyle = { color: colors.secondaryText };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.greetingBlock}>
            <Text style={[styles.greeting, { color: colors.secondaryText }]}>
              {greeting}
            </Text>
            <Text style={[styles.userName, { color: colors.text }]}>
              {(currentUser?.name ?? 'BOSS JERVSS').toUpperCase()}
            </Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              accessibilityLabel="Open notifications"
              accessibilityRole="button"
              onPress={() => router.push('/notifications')}
              style={[styles.headerButton, { backgroundColor: colors.surface }]}
            >
              <Ionicons name="notifications-outline" size={24} color={colors.text} />
              {!!summary?.unreadNotifications && (
                <View style={styles.notificationBadge}>
                  <Text style={styles.notificationBadgeText}>
                    {summary.unreadNotifications > 9 ? '9+' : summary.unreadNotifications}
                  </Text>
                </View>
              )}
            </Pressable>
            <Pressable
              accessibilityLabel="Open settings"
              accessibilityRole="button"
              onPress={() => router.push('/settings')}
              style={[styles.headerButton, { backgroundColor: colors.surface }]}
            >
              <Ionicons name="settings-outline" size={24} color={colors.text} />
            </Pressable>
          </View>
        </View>

        {isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={accent} />
            <Text style={[styles.loadingText, mutedTextStyle]}>
              Loading your dashboard...
            </Text>
          </View>
        ) : errorMessage ? (
          <View style={[cardStyle, styles.errorCard]}>
            <Ionicons name="alert-circle-outline" size={22} color={accent} />
            <Text style={[styles.errorText, { color: colors.text }]}>
              {errorMessage}
            </Text>
          </View>
        ) : summary ? (
          <>
            <View style={styles.balanceCard}>
              <View style={styles.balanceCopy}>
                <Text style={styles.balanceLabel}>TOTAL BALANCE</Text>
                <Text style={styles.balanceAmount}>
                  {formatCurrency(summary.monthlyBudget)}
                </Text>
                <View style={styles.balanceDetails}>
                  <Text style={styles.balanceDetailText}>Used: </Text>
                  <Text style={styles.balanceDetailStrong}>
                    {formatCurrency(summary.spentThisMonth)}
                  </Text>
                  <Text style={styles.balanceDetailText}> / Budget </Text>
                  <Text style={styles.balanceRemaining}>
                    {formatCurrency(summary.remainingBudget)}
                  </Text>
                </View>
              </View>
              <Image
                accessibilityIgnoresInvertColors
                source={require('../../../assets/Gemini_Generated_Image_e1erwe1erwe1erwe (1).png')}
                style={styles.balanceImage}
              />
            </View>

            <View style={styles.summaryRow}>
              <View style={[cardStyle, styles.dailyCard]}>
                <View style={styles.dailyInfo}>
                  <View style={styles.dailyLabelRow}>
                    <Ionicons name="warning-outline" size={13} color={accent} />
                    <Text style={[styles.dailyLabel, { color: colors.text }]}>
                      Daily Gastos
                    </Text>
                  </View>
                  <Text style={[styles.dailyAmount, { color: colors.text }]}>
                    {formatCurrency(summary.spentToday)}
                  </Text>
                  <Text style={[styles.weeklyProgressLabel, mutedTextStyle]}>
                    Weekly
                  </Text>
                  <Text style={[styles.weeklyProgressLabel, mutedTextStyle]}>
                    Progress
                  </Text>
                </View>
                <View style={styles.progressRing}>
                  <PieChart
                    backgroundColor={colors.surface}
                    data={ringData}
                    donut
                    innerCircleColor={colors.surface}
                    innerRadius={24}
                    radius={32}
                    centerLabelComponent={() => (
                      <Text style={[styles.progressPercent, { color: colors.text }]}>
                        {summary.monthlyBudget > 0
                          ? `${summary.budgetUsagePercent}%`
                          : '--'}
                      </Text>
                    )}
                  />
                </View>
              </View>

              <View style={[cardStyle, styles.weeklyCard]}>
                {summary.spentThisWeek > 0 ? (
                  <BarChart
                    data={weekdayBars.map((item, index) => ({
                      value: item.amount,
                      label: weekdayLabels[index],
                      frontColor: item.amount > 0 ? accent : colors.border,
                    }))}
                    barBorderRadius={4}
                    barWidth={9}
                    endSpacing={2}
                    height={65}
                    hideRules
                    hideYAxisText
                    initialSpacing={3}
                    isAnimated
                    maxValue={Math.max(1, ...weekdayBars.map((item) => item.amount))}
                    noOfSections={3}
                    spacing={Math.max(
                      4,
                      (weeklyChartWidth - weekdayBars.length * 9 - 10) /
                        Math.max(weekdayBars.length - 1, 1),
                    )}
                    xAxisColor={colors.border}
                    xAxisLabelTextStyle={{
                      color: colors.secondaryText,
                      fontSize: 9,
                    }}
                    yAxisColor={colors.border}
                    width={weeklyChartWidth}
                  />
                ) : (
                  <View style={styles.emptyWeekly}>
                    <Text style={[styles.emptyWeeklyText, mutedTextStyle]}>
                      No spending
                    </Text>
                    <View style={styles.weekdayLabels}>
                      {weekdayLabels.map((day, index) => (
                        <Text
                          key={`${day}-${index}`}
                          style={[styles.weekdayLabel, mutedTextStyle]}
                        >
                          {day}
                        </Text>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.sectionHeading}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Upcoming contribution
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/expenses')}
              >
                <Text style={styles.seeAll}>See all</Text>
              </Pressable>
            </View>
            <View style={styles.contributionsRow}>
              {summary.recentContributions.length ? (
                summary.recentContributions.slice(0, 2).map((entry, index) => {
                  const highlighted = index === 0;
                  return (
                    <View
                      key={entry.id}
                      style={[
                        styles.contributionCard,
                        {
                          backgroundColor: highlighted ? accent : colors.surface,
                        },
                      ]}
                    >
                      <View style={styles.contributionCardTop}>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.contributionName,
                            { color: highlighted ? '#ffffff' : colors.text },
                          ]}
                        >
                          {entry.label}
                        </Text>
                        <Ionicons
                          name="ellipsis-vertical"
                          size={17}
                          color={highlighted ? '#ffffff' : colors.text}
                        />
                      </View>
                      <Text
                        style={[
                          styles.contributionAmount,
                          { color: highlighted ? '#ffffff' : colors.text },
                        ]}
                      >
                        {formatCurrency(entry.amount)}
                      </Text>
                      <Text
                        style={[
                          styles.contributionDate,
                          {
                            color: highlighted
                              ? 'rgba(255,255,255,0.82)'
                              : colors.secondaryText,
                          },
                        ]}
                      >
                        {formatEntryDate(entry.createdAt)}
                      </Text>
                    </View>
                  );
                })
              ) : (
                <View
                  style={[
                    styles.emptyContribution,
                    { backgroundColor: colors.surface },
                  ]}
                >
                  <Text style={[styles.emptyContributionText, mutedTextStyle]}>
                    No contributions yet
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.sectionHeading}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Recent Expenses
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/expenses')}
              >
                <Text style={styles.seeAll}>See all</Text>
              </Pressable>
            </View>
            <View style={[cardStyle, styles.expensesCard]}>
              {summary.recentExpenses.length ? (
                summary.recentExpenses.map((entry, index) => {
                  const appearance = getCategoryAppearance(entry);
                  return (
                    <View
                      key={entry.id}
                      style={[
                        styles.expenseRow,
                        index < summary.recentExpenses.length - 1 && {
                          borderBottomColor: colors.border,
                          borderBottomWidth: StyleSheet.hairlineWidth,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.expenseIcon,
                          { backgroundColor: appearance.background },
                        ]}
                      >
                        <Ionicons
                          name={appearance.icon}
                          size={19}
                          color={appearance.color}
                        />
                      </View>
                      <View style={styles.expenseDetails}>
                        <Text
                          numberOfLines={1}
                          style={[styles.expenseName, { color: colors.text }]}
                        >
                          {entry.label}
                        </Text>
                        <Text style={[styles.expenseDate, mutedTextStyle]}>
                          {formatEntryDate(entry.createdAt)}
                        </Text>
                      </View>
                      <View style={styles.expenseAmountGroup}>
                        <Text
                          style={[
                            styles.expenseAmount,
                            { color: appearance.color },
                          ]}
                        >
                          -{formatCurrency(entry.amount)}
                        </Text>
                        <Text style={[styles.expenseCategory, mutedTextStyle]}>
                          {entry.category ?? 'Expense'}
                        </Text>
                      </View>
                    </View>
                  );
                })
              ) : (
                <Text style={[styles.emptyExpenses, mutedTextStyle]}>
                  Your recent expenses will appear here.
                </Text>
              )}
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 92,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  greetingBlock: {
    flex: 1,
  },
  greeting: {
    fontSize: 11,
    marginBottom: 2,
  },
  userName: {
    fontSize: 16,
    fontWeight: '900',
  },
  headerActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 7,
  },
  headerButton: {
    alignItems: 'center',
    borderRadius: 18,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  notificationBadge: {
    alignItems: 'center',
    backgroundColor: '#e0445b',
    borderColor: '#ffffff',
    borderRadius: 7,
    borderWidth: 1.5,
    height: 14,
    justifyContent: 'center',
    minWidth: 14,
    paddingHorizontal: 2,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  notificationBadgeText: {
    color: '#ffffff',
    fontSize: 7,
    fontWeight: '700',
  },
  loading: {
    alignItems: 'center',
    gap: 12,
    justifyContent: 'center',
    minHeight: 250,
  },
  loadingText: {
    fontSize: 12,
  },
  card: {
    borderRadius: 16,
    padding: 10,
  },
  errorCard: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
  },
  balanceCard: {
    backgroundColor: '#ed4d85',
    borderRadius: 9,
    height: 124,
    justifyContent: 'center',
    marginBottom: 10,
    overflow: 'hidden',
    paddingHorizontal: 16,
  },
  balanceCopy: {
    maxWidth: '75%',
    zIndex: 1,
  },
  balanceLabel: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '500',
    marginBottom: 4,
  },
  balanceAmount: {
    color: '#ffffff',
    fontSize: 27,
    fontWeight: '900',
  },
  balanceDetails: {
    alignItems: 'center',
    flexDirection: 'row',
    marginTop: 4,
  },
  balanceDetailText: {
    color: '#ffffff',
    fontSize: 10,
    
  },
  balanceDetailStrong: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  balanceRemaining: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
  balanceImage: {
    bottom: -8,
    height: 120,
    position: 'absolute',
    right: 4,
    width: 120,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  dailyCard: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    height: 100,
    justifyContent: 'space-between',
    minWidth: 0,
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  dailyInfo: {
    flex: 1,
    minWidth: 0,
  },
  dailyLabelRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 3,
  },
  dailyLabel: {
    fontSize: 8,
    fontWeight: '700',
  },
  dailyAmount: {
    fontSize: 12,
    fontWeight: '800',
    marginTop: 7,
  },
  weeklyProgressLabel: {
    fontSize: 8,
    lineHeight: 10,
  },
  progressRing: {
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  progressPercent: {
    fontSize: 10,
    fontWeight: '800',
  },
  weeklyCard: {
    alignItems: 'center',
    flex: 1,
    height: 100,
    justifyContent: 'center',
    minWidth: 0,
    overflow: 'hidden',
    paddingHorizontal: 5,
    paddingVertical: 3,
  },
  emptyWeekly: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  emptyWeeklyText: {
    fontSize: 9,
    marginBottom: 8,
  },
  weekdayLabels: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  weekdayLabel: {
    fontSize: 9,
  },
  sectionHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
    marginTop: 1,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  seeAll: {
    color: '#222228',
    fontSize: 10,
    fontWeight: '500',
  },
  contributionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  contributionCard: {
    borderRadius: 15,
    flex: 1,
    height: 100,
    justifyContent: 'center',
    minWidth: 0,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  contributionCardTop: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  contributionName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '800',
    marginRight: 4,
  },
  contributionAmount: {
    fontSize: 17,
    fontWeight: '900',
    marginTop: 2,
  },
  contributionDate: {
    fontSize: 10,
    marginTop: 2,
  },
  emptyContribution: {
    borderRadius: 15,
    height: 100,
    justifyContent: 'center',
    paddingHorizontal: 14,
    width: '100%',
  },
  emptyContributionText: {
    fontSize: 10,
  },
  expensesCard: {
    borderRadius: 10,
    marginBottom: 18,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  expenseRow: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 58,
    paddingVertical: 7,
  },
  expenseIcon: {
    alignItems: 'center',
    borderRadius: 9,
    height: 39,
    justifyContent: 'center',
    width: 39,
  },
  expenseDetails: {
    flex: 1,
    marginLeft: 9,
    minWidth: 0,
  },
  expenseName: {
    fontSize: 10,
    fontWeight: '700',
  },
  expenseDate: {
    fontSize: 8,
    marginTop: 3,
  },
  expenseAmountGroup: {
    alignItems: 'flex-end',
    marginLeft: 6,
  },
  expenseAmount: {
    fontSize: 15,
    fontWeight: '900',
  },
  expenseCategory: {
    fontSize: 8,
    fontWeight: '600',
    marginTop: 3,
  },
  emptyExpenses: {
    fontSize: 10,
    paddingVertical: 18,
  },
});
