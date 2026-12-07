import { Stack } from 'expo-router';

import { useTheme } from '@/design-system';

export const unstable_settings = { anchor: 'learn' };

export default function LearningLayout() {
  const theme = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background.default },
      }}
    />
  );
}
