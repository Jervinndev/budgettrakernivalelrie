import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/hooks/use-app-theme';
import { createEntry, type EntryKind } from '@/lib/local-database';

const leftRoutes = [
  { name: 'dashboard', icon: 'home-outline', activeIcon: 'home' },
] as const;

const rightRoutes = [
  { name: 'expenses', icon: 'wallet-outline', activeIcon: 'wallet' },
] as const;

const entryTypes: { kind: EntryKind; label: string }[] = [
  { kind: 'expense', label: 'Expenses' },
  { kind: 'budget', label: 'Budget' },
  { kind: 'contribution', label: 'Contribution' },
];

const expenseCategories = ['Grocery', 'Food', 'Transportation', 'Bills', 'Other'];

function CustomTabBar({
  state,
  navigateToTab,
}: {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const [isAddDrawerOpen, setIsAddDrawerOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<EntryKind>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [contributionName, setContributionName] = useState('');
  const [showCategories, setShowCategories] = useState(false);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const renderRoute = (
    route: (typeof leftRoutes)[number] | (typeof rightRoutes)[number],
  ) => {
    const targetRoute = state.routes.find((stateRoute) => stateRoute.name === route.name);
    if (!targetRoute) {
      return null;
    }

    const active = state.routes[state.index]?.name === route.name;
    return (
      <Pressable
        key={route.name}
        accessibilityRole="button"
        accessibilityLabel={route.name === 'dashboard' ? 'Dashboard' : 'Expenses'}
        accessibilityState={{ selected: active }}
        onPress={() => navigateToTab(targetRoute.key)}
        style={styles.tabButton}
      >
        <Ionicons
          name={active ? route.activeIcon : route.icon}
          size={23}
          color={active ? '#ed4d85' : colors.secondaryText}
        />
      </Pressable>
    );
  };

  const openAddDrawer = () => {
    setSelectedType('expense');
    setFormError('');
    setShowCategories(false);
    setIsAddDrawerOpen(true);
  };

  const submitEntry = async () => {
    const parsedAmount = Number(amount.trim().replace(/,/g, ''));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError('Enter an amount greater than zero.');
      return;
    }
    if (selectedType === 'expense' && !category) {
      setFormError('Choose an expense category.');
      return;
    }
    if (selectedType === 'contribution' && !contributionName.trim()) {
      setFormError('Enter a contribution name.');
      return;
    }

    const label = selectedType === 'budget'
      ? 'Monthly budget'
      : selectedType === 'contribution'
        ? contributionName.trim()
        : category;

    setIsSaving(true);
    setFormError('');
    try {
      await createEntry({
        kind: selectedType,
        amount: parsedAmount,
        label,
        category: selectedType === 'expense' ? category : undefined,
      });
      setIsAddDrawerOpen(false);
      setAmount('');
      setCategory('');
      setContributionName('');
      Alert.alert('Added', `${entryTypes.find(({ kind }) => kind === selectedType)?.label} saved.`);
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Unable to save this entry.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const currentDate = new Date().toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <>
      <View
        pointerEvents="box-none"
        style={[
          styles.tabBarWrapper,
          { bottom: Math.max(insets.bottom, 12) },
        ]}
      >
        <View style={[styles.tabBar, { backgroundColor: colors.surface }]}>
          <View style={styles.tabGroup}>
            {leftRoutes.map(renderRoute)}
          </View>
          <View style={styles.centerGap} />
          <View style={styles.tabGroup}>
            {rightRoutes.map(renderRoute)}
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add expense, budget, or contribution"
          accessibilityState={{ expanded: isAddDrawerOpen }}
          onPress={openAddDrawer}
          style={({ pressed }) => [
            styles.addButton,
            { borderColor: colors.background },
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="add" size={30} color="#fff" />
        </Pressable>
      </View>

      <Modal
        animationType="slide"
        onRequestClose={() => setIsAddDrawerOpen(false)}
        statusBarTranslucent
        transparent
        visible={isAddDrawerOpen}
      >
        <View style={styles.drawerModal}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close add form"
            onPress={() => setIsAddDrawerOpen(false)}
            style={styles.drawerBackdrop}
          />
          <View
            style={[
              styles.drawerSheet,
              {
                backgroundColor: colors.background,
                paddingBottom: Math.max(insets.bottom, 20),
              },
            ]}
          >
            <View style={styles.drawerHandle} />
            <ScrollView
              contentContainerStyle={styles.drawerContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.drawerHeader}>
                <View>
                  <Text style={[styles.drawerTitle, { color: colors.text }]}>
                    What would you like to add?
                  </Text>
                  <Text style={[styles.drawerSubtitle, { color: colors.secondaryText }]}>
                    {selectedType === 'budget'
                      ? 'Set one monthly budget amount'
                      : selectedType === 'contribution'
                        ? 'Add a savings contribution'
                        : 'Record a purchase or payment'}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close add form"
                  onPress={() => setIsAddDrawerOpen(false)}
                  style={[styles.closeButton, { backgroundColor: colors.surface }]}
                >
                  <Ionicons name="close" size={20} color={colors.secondaryText} />
                </Pressable>
              </View>

              <View style={styles.entryTypeRow}>
                {entryTypes.map((type) => {
                  const selected = type.kind === selectedType;
                  return (
                    <Pressable
                      key={type.kind}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => {
                        setSelectedType(type.kind);
                        setFormError('');
                        setShowCategories(false);
                      }}
                      style={[
                        styles.entryTypeButton,
                        { backgroundColor: selected ? '#ef4b88' : colors.surface },
                      ]}
                    >
                      <Text
                        style={[
                          styles.entryTypeText,
                          { color: selected ? '#fff' : colors.text },
                        ]}
                      >
                        {type.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {selectedType === 'contribution' && (
                <>
                  <Text style={[styles.fieldLabel, { color: colors.text }]}>
                    Contribution name
                  </Text>
                  <TextInput
                    accessibilityLabel="Contribution name"
                    onChangeText={setContributionName}
                    placeholder="e.g. Emergency fund"
                    placeholderTextColor="#aaa3a7"
                    style={[
                      styles.textInput,
                      { backgroundColor: colors.input, color: colors.text },
                    ]}
                    value={contributionName}
                  />
                </>
              )}

              <Text style={[styles.fieldLabel, { color: colors.text }]}>
                {selectedType === 'budget' ? 'Monthly budget amount' : 'Amount'}
              </Text>
              <View style={[styles.amountInput, { backgroundColor: colors.input }]}>
                <Text style={[styles.currencySymbol, { color: colors.secondaryText }]}>
                  ₱
                </Text>
                <TextInput
                  accessibilityLabel="Amount"
                  keyboardType="decimal-pad"
                  onChangeText={setAmount}
                  placeholder="0.00"
                  placeholderTextColor="#aaa3a7"
                  style={[
                    styles.amountTextInput,
                    { backgroundColor: colors.input, color: colors.text },
                  ]}
                  value={amount}
                />
              </View>

              {selectedType === 'expense' && (
                <>
                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Category</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Expense category: ${category || 'Choose category'}`}
                    accessibilityState={{ expanded: showCategories }}
                    onPress={() => setShowCategories((visible) => !visible)}
                    style={[styles.categoryField, { backgroundColor: colors.input }]}
                  >
                    <View style={styles.categoryIcon}>
                      <Ionicons name="cart-outline" size={20} color="#ed4d85" />
                    </View>
                    <Text
                      style={[
                        styles.categoryValue,
                        { color: category ? colors.text : colors.subtleText },
                      ]}
                    >
                      {category || 'Choose category'}
                    </Text>
                    <Ionicons
                      name={showCategories ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color={colors.text}
                    />
                  </Pressable>
                  {showCategories && (
                    <View style={styles.categoryChoices}>
                      {expenseCategories.map((item) => (
                        <Pressable
                          key={item}
                          accessibilityRole="button"
                          onPress={() => {
                            setCategory(item);
                            setShowCategories(false);
                            setFormError('');
                          }}
                          style={[
                            styles.categoryChoice,
                            {
                              backgroundColor:
                                category === item ? '#ffe5f0' : colors.surface,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.categoryChoiceText,
                              {
                                color:
                                  category === item ? '#d83e75' : colors.text,
                                fontWeight: category === item ? '700' : '400',
                              },
                            ]}
                          >
                            {item}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  )}

                  <Text style={[styles.fieldLabel, { color: colors.text }]}>
                    Date & time
                  </Text>
                  <View style={[styles.dateField, { backgroundColor: colors.input }]}>
                    <Ionicons name="calendar-outline" size={18} color="#ed4d85" />
                    <Text style={[styles.dateValue, { color: colors.secondaryText }]}>
                      {currentDate}
                    </Text>
                  </View>
                </>
              )}

              {!!formError && <Text style={styles.formError}>{formError}</Text>}
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: isSaving, busy: isSaving }}
                disabled={isSaving}
                onPress={submitEntry}
                style={({ pressed }) => [
                  styles.submitButton,
                  pressed && !isSaving && styles.pressed,
                  isSaving && styles.disabledButton,
                ]}
              >
                <Text style={styles.submitButtonText}>
                  {isSaving ? 'SAVING...' : 'ADD'}
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
      }}
      tabBar={(props) => <CustomTabBar {...props} />}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={size}
              color={typeof color === 'string' ? color : '#8e8e93'}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="expenses"
        options={{
          title: 'Expenses',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? 'wallet' : 'wallet-outline'}
              size={size}
              color={typeof color === 'string' ? color : '#8e8e93'}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 64,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  tabBar: {
    position: 'absolute',
    left: 14,
    right: 14,
    height: 54,
    bottom: 4,
    borderRadius: 28,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
  },
  tabGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  centerGap: {
    width: 54,
  },
  tabButton: {
    flex: 1,
    maxWidth: 54,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    position: 'absolute',
    bottom: 6,
    left: '50%',
    marginLeft: -27,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#ed4d85',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
  },
  drawerModal: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(23, 23, 28, 0.38)',
  },
  drawerBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  drawerSheet: {
    height: '88%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  drawerContent: {
    paddingBottom: 8,
  },
  drawerHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    backgroundColor: '#d9d9dd',
    marginBottom: 17,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  drawerTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  drawerSubtitle: {
    fontSize: 11,
    marginTop: 4,
  },
  closeButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
  },
  entryTypeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 22,
  },
  entryTypeButton: {
    minHeight: 34,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: '#fff',
    paddingHorizontal: 8,
  },
  entryTypeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 8,
  },
  amountInput: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingHorizontal: 14,
  },
  currencySymbol: {
    color: '#a7a0a4',
    fontSize: 17,
    fontWeight: '700',
    marginRight: 8,
  },
  amountTextInput: {
    flex: 1,
    minHeight: 54,
    fontSize: 16,
  },
  textInput: {
    minHeight: 50,
    borderRadius: 10,
    paddingHorizontal: 14,
    color: '#29292f',
    fontSize: 13,
  },
  categoryField: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingHorizontal: 10,
  },
  categoryIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: '#ffe5f0',
    marginRight: 9,
  },
  categoryValue: {
    flex: 1,
    fontSize: 13,
  },
  categoryChoices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  categoryChoice: {
    minHeight: 30,
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: '#fff',
    paddingHorizontal: 12,
  },
  categoryChoiceText: {
    fontSize: 10,
  },
  dateField: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingHorizontal: 12,
    gap: 9,
  },
  dateValue: {
    fontSize: 12,
  },
  formError: {
    color: '#d83e75',
    fontSize: 11,
    marginTop: 12,
  },
  submitButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#ef4b88',
    marginTop: 22,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '900',
  },
  disabledButton: {
    opacity: 0.65,
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
});
