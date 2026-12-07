import { Stack } from 'expo-router';

import { useTheme } from '@/design-system';

export default function OnboardingLayout() {
  const theme = useTheme();
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background.default } }}
    />
  );
}
