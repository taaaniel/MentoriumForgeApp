import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Image } from 'react-native';
import type { EdgeInsets } from 'react-native-safe-area-context';

import { useBreakpoint, useTheme } from '@/design-system';
import { BottomNavigation, type NavigationDestination } from '@/design-system/components/organisms/BottomNavigation';
import { NavigationRail } from '@/design-system/components/organisms/NavigationRail';

import { brandAssets } from './brandAssets';
import { tabDestinations } from './navigation';
import { getShellStyles } from './shell.styles';
import { shellStrings } from './strings';

/** Phone (compact) → bottom bar; tablet (medium+) → rail (tab layout sets tabBarPosition 'left'). */
export function useTabBarPosition(): 'bottom' | 'left' {
  return useBreakpoint() === 'compact' ? 'bottom' : 'left';
}

/**
 * Custom tab bar for expo-router <Tabs>. Emits `tabPress` like the stock bar
 * (so screens can intercept), then navigates.
 */
export function AppTabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const destinations = tabDestinations(state.routes.map((r) => r.name));
  const focused = state.routes[state.index];

  const onSelect = (name: string) => {
    const route = state.routes.find((r) => r.name === name);
    if (!route) return;
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (route.key !== focused?.key && !event.defaultPrevented) navigateToTab(route.key);
  };

  return <AppNavigation destinations={destinations} selectedKey={focused?.name ?? ''} onSelect={onSelect} insets={insets} />;
}

interface AppNavigationProps {
  readonly destinations: readonly NavigationDestination[];
  readonly selectedKey: string;
  readonly onSelect: (name: string) => void;
  readonly insets: EdgeInsets;
}

export function AppNavigation({ destinations, selectedKey, onSelect, insets }: AppNavigationProps) {
  const theme = useTheme();
  const styles = getShellStyles(theme);
  const position = useTabBarPosition();

  if (position === 'left') {
    return (
      <NavigationRail
        destinations={destinations}
        selectedKey={selectedKey}
        onSelect={onSelect}
        insets={{ top: insets.top, bottom: insets.bottom, left: insets.left }}
        accessibilityLabel={shellStrings.navigationLabel}
        header={
          <Image
            source={brandAssets.mentoMark.source}
            style={styles.railMark}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
            accessible
            accessibilityLabel={shellStrings.appName}
          />
        }
      />
    );
  }
  return (
    <BottomNavigation
      destinations={destinations}
      selectedKey={selectedKey}
      onSelect={onSelect}
      insets={{ bottom: insets.bottom }}
      accessibilityLabel={shellStrings.navigationLabel}
    />
  );
}
