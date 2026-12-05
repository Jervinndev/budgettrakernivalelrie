import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PoppinsText as Text } from '@/components/poppins-text';
import { useAppTheme } from '@/hooks/use-app-theme';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeToAppData,
  type LocalNotification,
} from '@/lib/local-database';

const notificationColors: Record<string, { icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  expense: { icon: 'cart-outline', color: '#ff8059' },
  contribution: { icon: 'wallet-outline', color: '#8177ff' },
};

function formatTime(value: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;
  return new Date(value).toLocaleDateString('en-PH', {
    day: 'numeric',
    month: 'short',
  });
}

export default function NotificationsScreen() {
  const { colors } = useAppTheme();
  const [notifications, setNotifications] = useState<LocalNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const unreadCount = notifications.filter((notification) => !notification.readAt).length;

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const items = await getNotifications();
        if (active) {
          setNotifications(items);
        }
      } catch (error) {
        if (active) {
          Alert.alert(
            'Unable to load notifications',
            error instanceof Error ? error.message : 'Please try again.',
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

  const markAllAsRead = async () => {
    setIsUpdating(true);
    try {
      await markAllNotificationsRead();
    } catch (error) {
      Alert.alert(
        'Unable to update notifications',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const markAsRead = async (notification: LocalNotification) => {
    if (notification.readAt || isUpdating) return;
    setIsUpdating(true);
    try {
      await markNotificationRead(notification.id);
    } catch (error) {
      Alert.alert(
        'Unable to update notification',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="chevron-back" size={23} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>Notifications</Text>
        <Pressable
          accessibilityRole="button"
          disabled={unreadCount === 0 || isUpdating}
          onPress={() => void markAllAsRead()}
          style={styles.markButton}
        >
          <Text
            style={[
              styles.markText,
              { color: colors.accent },
              unreadCount === 0 && { color: colors.subtleText },
            ]}
          >
            Mark all
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.sectionTitle, { color: colors.secondaryText }]}>
          Recent
        </Text>
        <View style={[styles.notificationList, { backgroundColor: colors.surface }]}>
          {isLoading ? (
            <Text style={[styles.emptyText, { color: colors.secondaryText }]}>
              Loading notifications...
            </Text>
          ) : notifications.length ? (
            notifications.map((notification, index) => {
              const isRead = Boolean(notification.readAt);
              const appearance = notificationColors[notification.type] ??
                notificationColors.expense;
              const notificationColor = notification.type.startsWith('budget')
                ? colors.accent
                : appearance.color;
              return (
                <Pressable
                  key={notification.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${notification.title}. ${notification.message}`}
                  accessibilityState={{ selected: isRead }}
                  disabled={isUpdating}
                  onPress={() => void markAsRead(notification)}
                  style={[
                    styles.notificationRow,
                    !isRead && { backgroundColor: colors.softSurface },
                    index < notifications.length - 1 && {
                      borderBottomColor: colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.notificationIcon,
                      { backgroundColor: `${notificationColor}1a` },
                    ]}
                  >
                    <Ionicons
                      name={appearance.icon}
                      size={21}
                      color={notificationColor}
                    />
                  </View>
                  <View style={styles.notificationContent}>
                    <View style={styles.notificationHeading}>
                      <Text
                        style={[styles.notificationTitle, { color: colors.text }]}
                      >
                        {notification.title}
                      </Text>
                      <Text style={[styles.notificationTime, { color: colors.subtleText }]}>
                        {formatTime(notification.createdAt)}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.notificationMessage,
                        { color: colors.secondaryText },
                      ]}
                    >
                      {notification.message}
                    </Text>
                  </View>
                  {!isRead && (
                    <View style={[styles.unreadDot, { backgroundColor: colors.accent }]} />
                  )}
                </Pressable>
              );
            })
          ) : (
            <Text style={[styles.emptyText, { color: colors.secondaryText }]}>
              You&apos;re all caught up. New budget and expense updates will show here.
            </Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  backButton: {
    width: 40,
    height: 44,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontSize: 20,
    fontWeight: '800',
  },
  markButton: {
    paddingVertical: 8,
    paddingLeft: 8,
  },
  markText: {
    fontSize: 12,
    fontWeight: '700',
  },
  container: {
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 32,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
  },
  notificationList: {
    overflow: 'hidden',
    borderRadius: 16,
  },
  notificationRow: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  notificationIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationContent: {
    flex: 1,
    gap: 4,
  },
  notificationHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  notificationTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
  },
  notificationTime: {
    fontSize: 10,
  },
  notificationMessage: {
    fontSize: 11,
    lineHeight: 16,
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  emptyText: {
    fontSize: 12,
    lineHeight: 18,
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
});
