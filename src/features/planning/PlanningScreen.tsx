import { Stack } from 'expo-router';
import type { ReactNode } from 'react';

import { useTheme } from '@/design-system';
import { SettingsScreen } from '@/features/settings/components/SettingsLayout';

export interface PlanningScreenProps {
  readonly headerTitle: string;
  readonly children: ReactNode;
  readonly testID?: string;
}

/**
 * Shared chrome for goals / habits / calendar / stats: themed native header
 * (back button, safe area) + readable scrolling column. The header is a PENDING
 * DESIGN approximation (Figma draws a custom back chevron in the page heading).
 */
export function PlanningScreen({ headerTitle, children, testID }: PlanningScreenProps) {
  const theme = useTheme();
  const c = theme.colors;
  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: headerTitle,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: c.background.default },
          headerTintColor: c.action.accent,
          headerTitleStyle: { fontFamily: theme.typography.titleLarge.fontFamily, color: c.text.primary },
          headerBackButtonDisplayMode: 'minimal',
        }}
      />
      <SettingsScreen testID={testID}>{children}</SettingsScreen>
    </>
  );
}
