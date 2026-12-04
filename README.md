# Boss Jervs Expense Tracker

An Expo and React Native expense-tracking app with a three-page onboarding flow, demo login, and tab-based dashboard.

## Run the app

```bash
npm install
npx expo start
```

Open it in Expo Go, a development build, or a simulator. For code checks:

```bash
npx tsc --noEmit
npx expo lint
```

## App flow

On a fresh launch, `src/app/index.tsx` redirects to the onboarding flow:

1. **Get started** — `src/app/onboarding/start.tsx`, pink introduction with expense-tracking features.
2. **Track spending** — `src/app/onboarding/two.tsx`, category spending preview.
3. **Budget alerts** — `src/app/onboarding/three.tsx`, budget notification preview.
4. **Register** — `src/app/auth/register.tsx`, account creation form.
5. **Login** — `src/app/auth/login.tsx`; valid demo login opens the main tabs.

The three onboarding pages are grouped under `src/app/onboarding/` and share UI from `src/components/onboarding-screen.tsx`. Register and login are grouped under `src/app/auth/` and share `src/components/auth-screen.tsx`.

## Demo login

- **Email:** `demo@bossjervs.app`
- **Password:** `BossJervs123!`

This is a local demo check only. Credentials are hardcoded in the client, and there is no authentication server or persisted account yet. Registration and social sign-in are not connected. Do not use this mock login to protect real user data.

## Navigation and routes

Expo Router uses the files under `src/app` as routes. `src/app/_layout.tsx` defines the root stack and `src/app/(tabs)/_layout.tsx` defines the bottom tab bar. The home screen's bell opens `src/app/notifications.tsx`; sample notifications can be marked read.

| Route file | Purpose |
| --- | --- |
| `src/app/index.tsx` | Redirects to onboarding |
| `src/app/onboarding/start.tsx` | First onboarding page |
| `src/app/onboarding/two.tsx` | Second onboarding page |
| `src/app/onboarding/three.tsx` | Third onboarding page |
| `src/app/auth/register.tsx` | Registration screen |
| `src/app/auth/login.tsx` | Demo login; success opens the tabs |
| `src/app/notifications.tsx` | Notifications screen |
| `src/app/(tabs)/dashboard.tsx` | Home dashboard |
| `src/app/(tabs)/expenses.tsx` | Expenses |
| `src/app/(tabs)/settings.tsx` | Settings |
| `src/app/(tabs)/profile.tsx` | Profile |

Reusable screen UI is kept in `src/components`, outside the route directory so it is not treated as a screen.

## Splash screen

The native splash logo and background are configured in `app.json` under the `expo-splash-screen` plugin. Splash configuration changes require a new native build. Expo Go may not show the configured splash screen exactly as a standalone app does.
