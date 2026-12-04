import { SettingsInfoScreen } from '@/components/settings-info-screen';

export default function AboutScreen() {
  return (
    <SettingsInfoScreen
      title="About Application"
      sections={[
        {
          title: 'Your budget, in one place',
          body: 'Track your monthly budget, record expenses, and keep an eye on contributions from your dashboard.',
        },
        {
          title: 'Your data',
          body: 'Your account and financial entries are stored locally on this device using SQLite. Keep your device secure and remember your password.',
        },
      ]}
    />
  );
}
