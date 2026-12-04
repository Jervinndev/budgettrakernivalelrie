import { SettingsInfoScreen } from '@/components/settings-info-screen';

export default function FAQScreen() {
  return (
    <SettingsInfoScreen
      title="FAQ"
      sections={[
        {
          title: 'How does my remaining budget work?',
          body: 'The app subtracts expenses recorded during the current month from your latest monthly budget. Remaining budget will not go below zero.',
        },
        {
          title: 'When do I get budget alerts?',
          body: 'You receive an in-app alert when spending reaches 80% and 100% of your monthly budget. Each threshold alert is sent once per month.',
        },
        {
          title: 'Do contributions reduce my budget?',
          body: 'No. Contributions are tracked separately and do not count as expenses or reduce your remaining budget.',
        },
        {
          title: 'Where is my data stored?',
          body: 'Your account and entries are kept in the app database on this device; they are not synced to an online account.',
        },
      ]}
    />
  );
}
