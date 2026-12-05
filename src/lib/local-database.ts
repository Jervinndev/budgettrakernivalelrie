import * as bcrypt from 'bcryptjs';
import * as Crypto from 'expo-crypto';
import * as SQLite from 'expo-sqlite';
import {
  accentThemes,
  backgroundThemes,
  defaultAppearancePreferences,
  surfaceThemes,
  type AccentTheme,
  type AppearancePreferences,
  type BackgroundTheme,
  type SurfaceTheme,
} from '@/lib/theme';

bcrypt.setRandomFallback((length) => Array.from(Crypto.getRandomBytes(length)));

export type EntryKind = 'expense' | 'budget' | 'contribution';
export type EntryFilter = EntryKind | 'all';
export type BudgetPeriod = 'weekly' | 'biweekly' | 'monthly';
export type StoredEntry = {
  id: number;
  kind: EntryKind;
  amount: number;
  label: string;
  category: string | null;
  createdAt: string;
  budgetPeriod: BudgetPeriod;
};
export type NewEntry = {
  kind: EntryKind;
  amount: number;
  label: string;
  category?: string;
  budgetPeriod?: BudgetPeriod;
};
export type CurrentUser = {
  id: number;
  name: string;
  email: string;
};
export type DashboardSummary = {
  budgetAmount: number;
  budgetPeriod: BudgetPeriod;
  spentThisPeriod: number;
  remainingBudget: number;
  spentToday: number;
  spentThisWeek: number;
  budgetUsagePercent: number;
  weeklySpend: { day: string; date: string; amount: number }[];
  recentExpenses: StoredEntry[];
  recentContributions: StoredEntry[];
  unreadNotifications: number;
};
export type LocalNotification = {
  id: number;
  type: string;
  title: string;
  message: string;
  createdAt: string;
  readAt: string | null;
};

type UserRow = CurrentUser & { password_hash: string };
type EntryRow = StoredEntry;
type NotificationRow = LocalNotification;

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;
const entryListeners = new Set<() => void>();
const appDataListeners = new Set<() => void>();

function getLocalDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getLocalMonthKey(date: Date) {
  return getLocalDateKey(date).slice(0, 7);
}

function getBudgetPeriodRange(period: BudgetPeriod, date: Date) {
  let start: Date;
  let end: Date;

  if (period === 'monthly') {
    start = new Date(date.getFullYear(), date.getMonth(), 1);
    end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  } else {
    const dateOrdinal = Math.floor(
      Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000,
    );
    const weekOffset = period === 'weekly'
      ? (date.getDay() + 6) % 7
      : ((dateOrdinal - Math.floor(Date.UTC(1970, 0, 5) / 86_400_000)) % 14 + 14) % 14;
    start = new Date(date.getFullYear(), date.getMonth(), date.getDate() - weekOffset);
    end = new Date(start);
    end.setDate(start.getDate() + (period === 'weekly' ? 6 : 13));
  }

  return {
    start: getLocalDateKey(start),
    end: getLocalDateKey(end),
  };
}

function getBudgetPeriodLabel(period: BudgetPeriod) {
  if (period === 'biweekly') return 'bi-weekly';
  return period;
}

async function getBudgetAllocationTotal(
  database: SQLite.SQLiteDatabase,
  userId: number,
  period: BudgetPeriod,
  periodStart: string,
) {
  const allocation = await database.getFirstAsync<{ amount: number | null }>(
    `SELECT SUM(amount) AS amount FROM entries
     WHERE user_id = ? AND kind = 'budget' AND budget_period = ?
       AND budget_period_start = ?`,
    userId,
    period,
    periodStart,
  );
  return allocation?.amount ?? 0;
}

function formatCurrency(amount: number) {
  return `₱${new Intl.NumberFormat('en-PH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

function notifyAppDataChanged() {
  entryListeners.forEach((listener) => listener());
  appDataListeners.forEach((listener) => listener());
}

async function getDatabase() {
  if (!databasePromise) {
    const opening = SQLite.openDatabaseAsync('boss-jervs.db').then(async (database) => {
      await database.execAsync(`
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          email TEXT NOT NULL COLLATE NOCASE UNIQUE,
          password_hash TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS auth_session (
          singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE
        );
        CREATE TABLE IF NOT EXISTS entries (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          kind TEXT NOT NULL CHECK (kind IN ('expense', 'budget', 'contribution')),
          amount REAL NOT NULL CHECK (amount > 0),
          label TEXT NOT NULL,
          category TEXT,
          budget_period TEXT NOT NULL DEFAULT 'monthly',
          budget_period_start TEXT,
          created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS app_preferences (
          user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          dark_mode INTEGER NOT NULL CHECK (dark_mode IN (0, 1))
        );
        CREATE TABLE IF NOT EXISTS background_preferences (
          user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          background_theme TEXT NOT NULL DEFAULT 'default',
          accent_theme TEXT NOT NULL DEFAULT 'pink',
          surface_theme TEXT NOT NULL DEFAULT 'white'
        );
        CREATE TABLE IF NOT EXISTS notifications (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          type TEXT NOT NULL,
          title TEXT NOT NULL,
          message TEXT NOT NULL,
          period_key TEXT,
          created_at TEXT NOT NULL,
          read_at TEXT
        );
        CREATE INDEX IF NOT EXISTS notifications_user_created_idx
          ON notifications(user_id, created_at DESC);
      `);
      const entryColumns = await database.getAllAsync<{ name: string }>(
        'PRAGMA table_info(entries)',
      );
      if (!entryColumns.some(({ name }) => name === 'budget_period')) {
        await database.execAsync(
          "ALTER TABLE entries ADD COLUMN budget_period TEXT NOT NULL DEFAULT 'monthly'",
        );
      }
      if (!entryColumns.some(({ name }) => name === 'budget_period_start')) {
        await database.execAsync(
          'ALTER TABLE entries ADD COLUMN budget_period_start TEXT',
        );
      }
      const legacyBudgets = await database.getAllAsync<{
        id: number;
        budgetPeriod: BudgetPeriod;
        budgetDate: string | null;
      }>(
        `SELECT id, budget_period AS budgetPeriod,
                date(created_at, 'localtime') AS budgetDate
         FROM entries
         WHERE kind = 'budget' AND budget_period_start IS NULL`,
      );
      for (const budget of legacyBudgets) {
        if (!budget.budgetDate) {
          throw new Error('Unable to migrate an existing budget entry date.');
        }
        const [year, month, day] = budget.budgetDate.split('-').map(Number);
        const addedDate = new Date(year, month - 1, day);
        await database.runAsync(
          `UPDATE entries SET budget_period_start = ?
           WHERE id = ?`,
          getBudgetPeriodRange(budget.budgetPeriod, addedDate).start,
          budget.id,
        );
      }
      const appearanceColumns = await database.getAllAsync<{ name: string }>(
        'PRAGMA table_info(background_preferences)',
      );
      if (!appearanceColumns.some(({ name }) => name === 'accent_theme')) {
        await database.execAsync(
          "ALTER TABLE background_preferences ADD COLUMN accent_theme TEXT NOT NULL DEFAULT 'pink'",
        );
      }
      if (!appearanceColumns.some(({ name }) => name === 'surface_theme')) {
        await database.execAsync(
          "ALTER TABLE background_preferences ADD COLUMN surface_theme TEXT NOT NULL DEFAULT 'white'",
        );
      }
      return database;
    });

    databasePromise = opening.catch((error: unknown) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

export async function registerLocalAccount(
  name: string,
  email: string,
  password: string,
): Promise<'created' | 'email-exists' | 'password-too-long'> {
  if (bcrypt.truncates(password)) {
    return 'password-too-long';
  }

  const database = await getDatabase();
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await database.getFirstAsync<{ id: number }>(
    'SELECT id FROM users WHERE email = ?',
    normalizedEmail,
  );
  if (existingUser) {
    return 'email-exists';
  }

  const passwordHash = await bcrypt.hash(password, await bcrypt.genSalt(10));
  await database.withTransactionAsync(async () => {
    const result = await database.runAsync(
      'INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)',
      name.trim(),
      normalizedEmail,
      passwordHash,
      new Date().toISOString(),
    );
    await database.runAsync(
      `INSERT INTO auth_session (singleton, user_id) VALUES (1, ?)
       ON CONFLICT(singleton) DO UPDATE SET user_id = excluded.user_id`,
      result.lastInsertRowId,
    );
  });
  notifyAppDataChanged();
  return 'created';
}

export async function loginLocalAccount(email: string, password: string) {
  if (bcrypt.truncates(password)) {
    return false;
  }

  const database = await getDatabase();
  const user = await database.getFirstAsync<UserRow>(
    'SELECT id, name, email, password_hash FROM users WHERE email = ?',
    email.trim().toLowerCase(),
  );
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return false;
  }

  await database.runAsync(
    `INSERT INTO auth_session (singleton, user_id) VALUES (1, ?)
     ON CONFLICT(singleton) DO UPDATE SET user_id = excluded.user_id`,
    user.id,
  );
  notifyAppDataChanged();
  return true;
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const database = await getDatabase();
  return database.getFirstAsync<CurrentUser>(
    `SELECT users.id, users.name, users.email
     FROM users
     INNER JOIN auth_session ON auth_session.user_id = users.id
     WHERE auth_session.singleton = 1`,
  );
}

export async function logoutLocalAccount() {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM auth_session WHERE singleton = 1');
  notifyAppDataChanged();
}

export async function createEntry(entry: NewEntry) {
  const database = await getDatabase();
  const session = await database.getFirstAsync<{ user_id: number }>(
    'SELECT user_id FROM auth_session WHERE singleton = 1',
  );
  if (!session) {
    throw new Error('Please log in before adding an entry.');
  }

  const now = new Date();
  const createdAt = now.toISOString();
  const budgetPeriod = entry.budgetPeriod ?? 'monthly';
  const budgetPeriodRange = getBudgetPeriodRange(budgetPeriod, now);

  await database.withTransactionAsync(async () => {
    await database.runAsync(
      `INSERT INTO entries (
         user_id, kind, amount, label, category, budget_period, budget_period_start, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      session.user_id,
      entry.kind,
      entry.amount,
      entry.label.trim(),
      entry.category?.trim() || null,
      budgetPeriod,
      entry.kind === 'budget' ? budgetPeriodRange.start : null,
      createdAt,
    );

    if (entry.kind === 'expense') {
      await database.runAsync(
        `INSERT INTO notifications (user_id, type, title, message, created_at)
         VALUES (?, 'expense-added', 'Expense recorded', ?, ?)`,
        session.user_id,
        `${entry.label.trim()} expense of ${formatCurrency(entry.amount)} was added.`,
        createdAt,
      );
    } else if (entry.kind === 'budget') {
      const periodStart = budgetPeriodRange.start;
      const allocationTotal = await getBudgetAllocationTotal(
        database,
        session.user_id,
        budgetPeriod,
        periodStart,
      );
      await database.runAsync(
        `INSERT INTO notifications (user_id, type, title, message, period_key, created_at)
         VALUES (?, 'budget-changed', 'Budget updated', ?, ?, ?)`,
        session.user_id,
        `Added ${formatCurrency(entry.amount)} to your ${getBudgetPeriodLabel(budgetPeriod)} balance. You now have ${formatCurrency(allocationTotal)} for this period.`,
        `${budgetPeriod}:${periodStart}`,
        createdAt,
      );
    }

    if (entry.kind === 'expense' || entry.kind === 'budget') {
      const budget = await database.getFirstAsync<{
        budgetPeriod: BudgetPeriod;
      }>(
        `SELECT budget_period AS budgetPeriod FROM entries
         WHERE user_id = ? AND kind = 'budget'
         ORDER BY created_at DESC, id DESC
         LIMIT 1`,
        session.user_id,
      );

      if (budget) {
        const periodRange = getBudgetPeriodRange(budget.budgetPeriod, now);
        const allocationTotal = await getBudgetAllocationTotal(
          database,
          session.user_id,
          budget.budgetPeriod,
          periodRange.start,
        );
        if (allocationTotal > 0) {
          const total = await database.getFirstAsync<{ amount: number | null }>(
            `SELECT SUM(amount) AS amount FROM entries
             WHERE user_id = ? AND kind = 'expense'
               AND date(created_at, 'localtime') BETWEEN ? AND ?`,
            session.user_id,
            periodRange.start,
            periodRange.end,
          );
          const spent = total?.amount ?? 0;
          const periodKey = `${budget.budgetPeriod}:${periodRange.start}`;
          const alerts = [
            {
              threshold: 0.8,
              type: 'budget-80',
              title: 'Budget almost used',
              message: `You've used 80% of your ${getBudgetPeriodLabel(budget.budgetPeriod)} budget (${formatCurrency(spent)} of ${formatCurrency(allocationTotal)}).`,
            },
            {
              threshold: 1,
              type: 'budget-exceeded',
              title: 'Budget reached',
              message: `You've spent ${formatCurrency(spent)} against your ${formatCurrency(allocationTotal)} ${getBudgetPeriodLabel(budget.budgetPeriod)} budget.`,
            },
          ];

          for (const alert of alerts) {
            if (spent < allocationTotal * alert.threshold) {
              continue;
            }
            const existingAlert = await database.getFirstAsync<{ id: number }>(
              `SELECT id FROM notifications
               WHERE user_id = ? AND type = ? AND period_key = ?
               LIMIT 1`,
              session.user_id,
              alert.type,
              periodKey,
            );
            if (!existingAlert) {
              await database.runAsync(
                `INSERT INTO notifications (user_id, type, title, message, period_key, created_at)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                session.user_id,
                alert.type,
                alert.title,
                alert.message,
                periodKey,
                createdAt,
              );
            }
          }
        }
      }
    }
  });
  notifyAppDataChanged();
}

export async function getEntries(filter: EntryFilter): Promise<StoredEntry[]> {
  const database = await getDatabase();
  const session = await database.getFirstAsync<{ user_id: number }>(
    'SELECT user_id FROM auth_session WHERE singleton = 1',
  );
  if (!session) {
    return [];
  }

  const selectEntries = `
    SELECT id, kind, amount, label, category, budget_period AS budgetPeriod,
           created_at AS createdAt
    FROM entries
    WHERE user_id = ?
  `;
  if (filter === 'all') {
    return database.getAllAsync<EntryRow>(
      `${selectEntries} ORDER BY created_at DESC, id DESC`,
      session.user_id,
    );
  }
  return database.getAllAsync<EntryRow>(
    `${selectEntries} AND kind = ? ORDER BY created_at DESC, id DESC`,
    session.user_id,
    filter,
  );
}

export async function getCurrentBudgetPeriod(): Promise<BudgetPeriod> {
  const database = await getDatabase();
  const session = await database.getFirstAsync<{ user_id: number }>(
    'SELECT user_id FROM auth_session WHERE singleton = 1',
  );
  if (!session) {
    throw new Error('Please log in before adding a budget.');
  }

  const budget = await database.getFirstAsync<{ budgetPeriod: BudgetPeriod }>(
    `SELECT budget_period AS budgetPeriod FROM entries
     WHERE user_id = ? AND kind = 'budget'
     ORDER BY created_at DESC, id DESC
     LIMIT 1`,
    session.user_id,
  );
  return budget?.budgetPeriod ?? 'monthly';
}

export async function getExpensesOnDate(dateKey: string): Promise<StoredEntry[]> {
  const [year, month, day] = dateKey.split('-').map(Number);
  const selectedDate = new Date(year, month - 1, day);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)
    || selectedDate.getFullYear() !== year
    || selectedDate.getMonth() !== month - 1
    || selectedDate.getDate() !== day
  ) {
    throw new Error('Please choose a valid expense date.');
  }

  const database = await getDatabase();
  const session = await database.getFirstAsync<{ user_id: number }>(
    'SELECT user_id FROM auth_session WHERE singleton = 1',
  );
  if (!session) {
    return [];
  }

  return database.getAllAsync<EntryRow>(
    `SELECT id, kind, amount, label, category, budget_period AS budgetPeriod,
            created_at AS createdAt
     FROM entries
     WHERE user_id = ? AND kind = 'expense'
       AND date(created_at, 'localtime') = ?
     ORDER BY created_at DESC, id DESC`,
    session.user_id,
    dateKey,
  );
}

export function subscribeToEntries(listener: () => void) {
  entryListeners.add(listener);
  return () => {
    entryListeners.delete(listener);
  };
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const database = await getDatabase();
  const session = await database.getFirstAsync<{ user_id: number }>(
    'SELECT user_id FROM auth_session WHERE singleton = 1',
  );
  if (!session) {
    throw new Error('Please log in to view your dashboard.');
  }

  const now = new Date();
  const todayKey = getLocalDateKey(now);
  const monthKey = getLocalMonthKey(now);
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const mondayOffset = (weekStart.getDay() + 6) % 7;
  weekStart.setDate(weekStart.getDate() - mondayOffset);
  const weekKeys = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(weekStart);
    day.setDate(weekStart.getDate() + index);
    return getLocalDateKey(day);
  });

  const [
    budget,
    dailySpend,
    weeklySpendRows,
    recentExpenses,
    recentContributions,
    unread,
  ] = await Promise.all([
    database.getFirstAsync<{ budgetPeriod: BudgetPeriod }>(
      `SELECT budget_period AS budgetPeriod FROM entries
       WHERE user_id = ? AND kind = 'budget'
       ORDER BY created_at DESC, id DESC
       LIMIT 1`,
      session.user_id,
    ),
    database.getFirstAsync<{ amount: number | null }>(
      `SELECT SUM(amount) AS amount FROM entries
       WHERE user_id = ? AND kind = 'expense'
         AND date(created_at, 'localtime') = ?`,
      session.user_id,
      todayKey,
    ),
    database.getAllAsync<{ date: string; amount: number }>(
      `SELECT date(created_at, 'localtime') AS date, SUM(amount) AS amount
       FROM entries
       WHERE user_id = ? AND kind = 'expense'
         AND date(created_at, 'localtime') BETWEEN ? AND ?
       GROUP BY date(created_at, 'localtime')`,
      session.user_id,
      weekKeys[0],
      weekKeys[6],
    ),
    database.getAllAsync<EntryRow>(
      `SELECT id, kind, amount, label, category, budget_period AS budgetPeriod,
              created_at AS createdAt
       FROM entries
       WHERE user_id = ? AND kind = 'expense'
         AND strftime('%Y-%m', created_at, 'localtime') = ?
       ORDER BY created_at DESC, id DESC
       LIMIT 3`,
      session.user_id,
      monthKey,
    ),
    database.getAllAsync<EntryRow>(
      `SELECT id, kind, amount, label, category, budget_period AS budgetPeriod,
              created_at AS createdAt
       FROM entries
       WHERE user_id = ? AND kind = 'contribution'
       ORDER BY created_at DESC, id DESC
       LIMIT 3`,
      session.user_id,
    ),
    database.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND read_at IS NULL',
      session.user_id,
    ),
  ]);

  const budgetPeriod = budget?.budgetPeriod ?? 'monthly';
  const budgetRange = getBudgetPeriodRange(budgetPeriod, now);
  const budgetAmount = budget
    ? await getBudgetAllocationTotal(
      database,
      session.user_id,
      budgetPeriod,
      budgetRange.start,
    )
    : 0;
  const spentThisPeriod = (
    await database.getFirstAsync<{ amount: number | null }>(
      `SELECT SUM(amount) AS amount FROM entries
       WHERE user_id = ? AND kind = 'expense'
         AND date(created_at, 'localtime') BETWEEN ? AND ?`,
      session.user_id,
      budgetRange.start,
      budgetRange.end,
    )
  )?.amount ?? 0;
  const weeklySpendByDate = new Map(
    weeklySpendRows.map(({ date, amount }) => [date, amount]),
  );
  const weeklySpend = weekKeys.map((date) => {
    const [year, month, day] = date.split('-').map(Number);
    return {
      day: new Date(year, month - 1, day).toLocaleDateString('en-PH', {
        weekday: 'short',
      }),
      date,
      amount: weeklySpendByDate.get(date) ?? 0,
    };
  });

  return {
    budgetAmount,
    budgetPeriod,
    spentThisPeriod,
    remainingBudget: Math.max(0, budgetAmount - spentThisPeriod),
    spentToday: dailySpend?.amount ?? 0,
    spentThisWeek: weeklySpend.reduce((total, item) => total + item.amount, 0),
    budgetUsagePercent:
      budgetAmount > 0
        ? Math.min(100, Math.round((spentThisPeriod / budgetAmount) * 100))
        : 0,
    weeklySpend,
    recentExpenses,
    recentContributions,
    unreadNotifications: unread?.count ?? 0,
  };
}

export async function getNotifications(): Promise<LocalNotification[]> {
  const database = await getDatabase();
  const session = await database.getFirstAsync<{ user_id: number }>(
    'SELECT user_id FROM auth_session WHERE singleton = 1',
  );
  if (!session) {
    return [];
  }

  return database.getAllAsync<NotificationRow>(
    `SELECT id, type, title, message, created_at AS createdAt, read_at AS readAt
     FROM notifications
     WHERE user_id = ?
     ORDER BY created_at DESC, id DESC`,
    session.user_id,
  );
}

export async function markNotificationRead(notificationId: number) {
  const database = await getDatabase();
  const session = await database.getFirstAsync<{ user_id: number }>(
    'SELECT user_id FROM auth_session WHERE singleton = 1',
  );
  if (!session) {
    return;
  }

  await database.runAsync(
    `UPDATE notifications SET read_at = ?
     WHERE id = ? AND user_id = ? AND read_at IS NULL`,
    new Date().toISOString(),
    notificationId,
    session.user_id,
  );
  notifyAppDataChanged();
}

export async function markAllNotificationsRead() {
  const database = await getDatabase();
  const session = await database.getFirstAsync<{ user_id: number }>(
    'SELECT user_id FROM auth_session WHERE singleton = 1',
  );
  if (!session) {
    return;
  }

  await database.runAsync(
    `UPDATE notifications SET read_at = ?
     WHERE user_id = ? AND read_at IS NULL`,
    new Date().toISOString(),
    session.user_id,
  );
  notifyAppDataChanged();
}

export async function getDarkModePreference(): Promise<boolean | null> {
  const database = await getDatabase();
  const session = await database.getFirstAsync<{ user_id: number }>(
    'SELECT user_id FROM auth_session WHERE singleton = 1',
  );
  if (!session) {
    return null;
  }

  const preference = await database.getFirstAsync<{ dark_mode: number }>(
    'SELECT dark_mode FROM app_preferences WHERE user_id = ?',
    session.user_id,
  );
  return preference ? preference.dark_mode === 1 : null;
}

export async function setDarkModePreference(isDark: boolean) {
  const database = await getDatabase();
  const session = await database.getFirstAsync<{ user_id: number }>(
    'SELECT user_id FROM auth_session WHERE singleton = 1',
  );
  if (!session) {
    throw new Error('Please log in before changing appearance settings.');
  }

  await database.runAsync(
    `INSERT INTO app_preferences (user_id, dark_mode) VALUES (?, ?)
     ON CONFLICT(user_id) DO UPDATE SET dark_mode = excluded.dark_mode`,
    session.user_id,
    isDark ? 1 : 0,
  );
  notifyAppDataChanged();
}

export async function getAppearancePreferences(): Promise<AppearancePreferences> {
  const database = await getDatabase();
  const session = await database.getFirstAsync<{ user_id: number }>(
    'SELECT user_id FROM auth_session WHERE singleton = 1',
  );
  if (!session) {
    return { ...defaultAppearancePreferences };
  }

  const preference = await database.getFirstAsync<{
    background_theme: string;
    accent_theme: string;
    surface_theme: string;
  }>(
    `SELECT background_theme, accent_theme, surface_theme
     FROM background_preferences WHERE user_id = ?`,
    session.user_id,
  );
  return {
    backgroundTheme: backgroundThemes.find(
      ({ id }) => id === preference?.background_theme,
    )?.id ?? defaultAppearancePreferences.backgroundTheme,
    accentTheme: accentThemes.find(
      ({ id }) => id === preference?.accent_theme,
    )?.id ?? defaultAppearancePreferences.accentTheme,
    surfaceTheme: surfaceThemes.find(
      ({ id }) => id === preference?.surface_theme,
    )?.id ?? defaultAppearancePreferences.surfaceTheme,
  };
}

async function saveAppearancePreference(
  column: 'background_theme' | 'accent_theme' | 'surface_theme',
  value: string,
  options: readonly { id: string }[],
) {
  if (!options.some(({ id }) => id === value)) {
    throw new Error('Please choose a valid appearance color.');
  }
  const database = await getDatabase();
  const session = await database.getFirstAsync<{ user_id: number }>(
    'SELECT user_id FROM auth_session WHERE singleton = 1',
  );
  if (!session) {
    throw new Error('Please log in before changing appearance settings.');
  }

  await database.runAsync(
    `INSERT INTO background_preferences (user_id, ${column}) VALUES (?, ?)
     ON CONFLICT(user_id) DO UPDATE SET ${column} = excluded.${column}`,
    session.user_id,
    value,
  );
  notifyAppDataChanged();
}

export async function setBackgroundThemePreference(theme: BackgroundTheme) {
  await saveAppearancePreference('background_theme', theme, backgroundThemes);
}

export async function setAccentThemePreference(theme: AccentTheme) {
  await saveAppearancePreference('accent_theme', theme, accentThemes);
}

export async function setSurfaceThemePreference(theme: SurfaceTheme) {
  await saveAppearancePreference('surface_theme', theme, surfaceThemes);
}

export async function changeLocalPassword(
  currentPassword: string,
  newPassword: string,
): Promise<boolean> {
  if (bcrypt.truncates(newPassword)) {
    throw new Error('Password must be 72 bytes or fewer.');
  }

  const database = await getDatabase();
  const session = await database.getFirstAsync<{ user_id: number }>(
    'SELECT user_id FROM auth_session WHERE singleton = 1',
  );
  if (!session) {
    throw new Error('Please log in before changing your password.');
  }

  const user = await database.getFirstAsync<{ password_hash: string }>(
    'SELECT password_hash FROM users WHERE id = ?',
    session.user_id,
  );
  if (!user || !(await bcrypt.compare(currentPassword, user.password_hash))) {
    return false;
  }

  const passwordHash = await bcrypt.hash(newPassword, await bcrypt.genSalt(10));
  await database.runAsync(
    'UPDATE users SET password_hash = ? WHERE id = ?',
    passwordHash,
    session.user_id,
  );
  return true;
}

export async function deleteLocalAccount(password: string): Promise<boolean> {
  if (bcrypt.truncates(password)) {
    return false;
  }

  const database = await getDatabase();
  const session = await database.getFirstAsync<{ user_id: number }>(
    'SELECT user_id FROM auth_session WHERE singleton = 1',
  );
  if (!session) {
    throw new Error('Please log in before deleting your account.');
  }

  const user = await database.getFirstAsync<{ password_hash: string }>(
    'SELECT password_hash FROM users WHERE id = ?',
    session.user_id,
  );
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return false;
  }

  await database.runAsync('DELETE FROM users WHERE id = ?', session.user_id);
  notifyAppDataChanged();
  return true;
}

export function subscribeToAppData(listener: () => void) {
  appDataListeners.add(listener);
  return () => {
    appDataListeners.delete(listener);
  };
}
