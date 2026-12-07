import { router, useSegments, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/design-system';

import { AppNavigation, useTabBarPosition } from './AppTabBar';
import { isTabRoute, TAB_ROUTES, tabDestinations, type TabRoute } from './navigation';
import { getShellStyles } from './shell.styles';

const destinations = tabDestinations(TAB_ROUTES);
const tabPaths: Record<TabRoute, Href> = {
  index: '/(tabs)',
  agents: '/(tabs)/agents',
  '(learning)': '/(tabs)/(learning)/learn',
  more: '/(tabs)/more',
};

function openTab(key: string) {
  if (isTabRoute(key)) router.dismissTo(tabPaths[key]);
}

/**
 * Sections without the app navigation: own navigation (onboarding, storybook) or a
 * focused flow where the bar steals space from the composer (conversation — SCR-QA-05).
 */
const FOCUSED_SECTIONS: ReadonlySet<string> = new Set(['onboarding', 'storybook', 'conversation']);

/** Supplies the app navigation to stack screens outside the tab navigator. */
export function AppNavigationFrame({ children }: { readonly children: ReactNode }) {
  const [section] = useSegments();
  const position = useTabBarPosition();
  const insets = useSafeAreaInsets();
  const styles = getShellStyles(useTheme());
  const showNavigation = Boolean(section && section !== '(tabs)' && !FOCUSED_SECTIONS.has(section));
  const rail = showNavigation && position === 'left';
  const navigation = showNavigation
    ? <AppNavigation destinations={destinations} selectedKey="" onSelect={openTab} insets={insets} />
    : null;

  return (
    <View style={[styles.tabsRoot, rail && styles.navigationRow]}>
      {rail ? navigation : null}
      <View style={styles.tabsRoot}>{children}</View>
      {rail ? null : navigation}
    </View>
  );
}
