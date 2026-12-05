import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '@/hooks/use-app-theme';
import { PoppinsText as Text } from '@/components/poppins-text';

type OnboardingScreenProps = {
  page: 1 | 2 | 3;
  onNext: () => void;
  onBack?: () => void;
};

const pageContent = {
  1: {
    title: ['START', 'TRACKING', 'YOUR', 'EXPENSES'],
    accentLine: 1,
    button: 'GET STARTED',
  },
  2: {
    title: ['KNOW WHERE', 'YOUR MONEY', 'GOES'],
    accentLine: 1,
    button: 'CONTINUE',
  },
  3: {
    title: ['STAY ON TOP', 'OF YOUR', 'BUDGET'],
    accentLine: 2,
    button: 'CREATE ACCOUNT',
  },
} as const;

const benefits = [
  { icon: 'receipt-outline' as const, label: 'Scan Receipts', detail: 'Automatically' },
  { icon: 'pie-chart-outline' as const, label: 'Track Spending', detail: 'by Category' },
  { icon: 'notifications-outline' as const, label: 'Get Budget', detail: 'Alerts' },
];

export function OnboardingScreen({ page, onNext, onBack }: OnboardingScreenProps) {
  const { colors } = useAppTheme();
  const content = pageContent[page];

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.accent }]}
      edges={['top', 'bottom']}
    >
      <View style={[styles.container, { backgroundColor: colors.accent }]}>
        <View style={styles.topBar}>
          {onBack ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={onBack}
              style={styles.backButton}
            >
              <Ionicons name="chevron-back" size={22} color="#fff" />
            </Pressable>
          ) : (
            <View style={styles.backButton} />
          )}
          <Text style={styles.pageNumber}>{page} / 3</Text>
        </View>

        <View style={styles.heading}>
          {content.title.map((line, index) => (
            <Text
              key={line}
              style={[styles.headingLine, index === content.accentLine && styles.headingAccent]}
            >
              {line}
            </Text>
          ))}
        </View>

        <View style={styles.visualArea}>
          {page === 1 && (
            <View style={styles.benefitStack}>
              {benefits.map((benefit, index) => (
                <View
                  key={benefit.label}
                  style={[
                    styles.benefitPill,
                    { backgroundColor: colors.surface },
                    index % 2 === 0 ? styles.pillRight : styles.pillLeft,
                  ]}
                >
                  <View style={[styles.benefitIcon, { backgroundColor: colors.accentSoft }]}>
                    <Ionicons name={benefit.icon} size={22} color={colors.accent} />
                  </View>
                  <View style={styles.benefitText}>
                    <Text style={styles.benefitLabel}>{benefit.label}</Text>
                    <Text style={styles.benefitDetail}>{benefit.detail}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {page === 2 && (
            <View style={[styles.previewCard, { backgroundColor: colors.surface }]}>
              <View style={styles.previewHeader}>
                <View>
                  <Text style={styles.previewLabel}>THIS MONTH</Text>
                  <Text style={styles.previewAmount}>₱4,500</Text>
                </View>
                <View style={styles.previewBadge}>
                  <Ionicons name="trending-up" size={18} color="#36c86b" />
                </View>
              </View>
              {[
                { label: 'Food', amount: '₱1,800', icon: 'restaurant-outline' as const, width: '72%', color: '#ff946f' },
                { label: 'Transport', amount: '₱1,200', icon: 'car-outline' as const, width: '52%', color: '#8379ff' },
                { label: 'Shopping', amount: '₱900', icon: 'bag-outline' as const, width: '40%', color: colors.accent },
              ].map((item) => (
                <View key={item.label} style={styles.categoryPreview}>
                  <View style={styles.categoryPreviewTop}>
                    <View style={styles.categoryPreviewName}>
                      <Ionicons name={item.icon} size={16} color={item.color} />
                      <Text style={styles.categoryLabel}>{item.label}</Text>
                    </View>
                    <Text style={styles.categoryAmount}>{item.amount}</Text>
                  </View>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: item.width, backgroundColor: item.color }]} />
                  </View>
                </View>
              ))}
            </View>
          )}

          {page === 3 && (
            <View style={[styles.alertCard, { backgroundColor: colors.surface }]}>
              <View style={[styles.alertIcon, { backgroundColor: colors.accentSoft }]}>
                <Ionicons name="notifications" size={25} color={colors.accent} />
              </View>
              <View style={styles.alertCopy}>
                <Text style={styles.alertTitle}>Budget alert</Text>
                <Text style={styles.alertMessage}>You have used 80% of your food budget.</Text>
              </View>
              <View style={[styles.alertAmount, { backgroundColor: colors.accentSoft }]}>
                <Text style={[styles.alertAmountText, { color: colors.accent }]}>80%</Text>
              </View>
            </View>
          )}
        </View>

        <View style={styles.footer}>
          <View style={styles.pageDots}>
            {[1, 2, 3].map((dot) => (
              <View key={dot} style={[styles.pageDot, dot === page && styles.activePageDot]} />
            ))}
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={onNext}
            style={({ pressed }) => [
              styles.nextButton,
              { backgroundColor: colors.surface },
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.nextButtonText}>{content.button}</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 18,
    paddingBottom: 10,
  },
  topBar: {
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageNumber: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    fontWeight: '700',
  },
  heading: {
    marginTop: 16,
    marginBottom: 12,
  },
  headingLine: {
    color: '#fff',
    fontSize: 42,
    lineHeight: 39,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  headingAccent: {
    color: '#54f15d',
  },
  visualArea: {
    flex: 1,
    justifyContent: 'center',
  },
  benefitStack: {
    gap: 16,
  },
  benefitPill: {
    minHeight: 72,
    width: '82%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  pillRight: {
    alignSelf: 'flex-end',
    borderRadius: 38,
  },
  pillLeft: {
    alignSelf: 'flex-start',
    borderRadius: 38,
  },
  benefitIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitText: {
    flex: 1,
    paddingHorizontal: 10,
  },
  benefitLabel: {
    color: '#66616a',
    fontSize: 13,
    fontWeight: '600',
  },
  benefitDetail: {
    color: '#66616a',
    fontSize: 13,
  },
  previewCard: {
    borderRadius: 24,
    padding: 20,
    gap: 18,
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  previewLabel: {
    color: '#92909a',
    fontSize: 11,
    fontWeight: '700',
  },
  previewAmount: {
    color: '#26232a',
    fontSize: 28,
    fontWeight: '900',
    marginTop: 3,
  },
  previewBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#e8f9ec',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryPreview: {
    gap: 8,
  },
  categoryPreviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryPreviewName: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryLabel: {
    color: '#4d4a52',
    fontSize: 13,
    fontWeight: '600',
  },
  categoryAmount: {
    color: '#4d4a52',
    fontSize: 12,
    fontWeight: '700',
  },
  progressTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: '#f2f0f3',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 22,
    padding: 16,
    gap: 12,
  },
  alertIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertCopy: {
    flex: 1,
  },
  alertTitle: {
    color: '#24222a',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 3,
  },
  alertMessage: {
    color: '#77727b',
    fontSize: 12,
    lineHeight: 17,
  },
  alertAmount: {
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  alertAmountText: {
    fontSize: 12,
    fontWeight: '800',
  },
  footer: {
    alignItems: 'center',
    gap: 16,
  },
  pageDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  pageDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  activePageDot: {
    width: 22,
  },
  nextButton: {
    width: '100%',
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextButtonText: {
    color: '#24222a',
    fontSize: 12,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
});
