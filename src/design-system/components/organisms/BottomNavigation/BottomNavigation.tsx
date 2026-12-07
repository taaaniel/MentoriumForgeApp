import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { Icon } from '../../../icons/Icon';
import { useTheme } from '../../../themes/ThemeProvider';
import {
  getBottomNavigationStyles,
  NAVIGATION_ICON_SIZE,
  resolveBottomNavigationItemAppearance,
} from './BottomNavigation.styles';
import type { BottomNavigationProps, NavigationDestination } from './BottomNavigation.types';
import { isFocusVisible, isRegisteredIcon } from './navigationShared';

interface ItemProps {
  readonly destination: NavigationDestination;
  readonly selected: boolean;
  readonly onSelect: (key: string) => void;
  readonly onLongPress?: (key: string) => void;
}

function BottomNavigationItem({ destination, selected, onSelect, onLongPress }: ItemProps) {
  const theme = useTheme();
  const styles = getBottomNavigationStyles(theme);
  const [focusVisible, setFocusVisible] = useState(false);
  const appearance = resolveBottomNavigationItemAppearance({ selected, focusVisible }, theme);
  const icon = isRegisteredIcon(destination.icon) ? destination.icon : null;

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={destination.accessibilityLabel ?? destination.label}
      accessibilityState={{ selected }}
      {...(Platform.OS === 'web' ? { 'aria-selected': selected } : null)}
      testID={destination.testID}
      onPress={() => onSelect(destination.key)}
      onLongPress={onLongPress ? () => onLongPress(destination.key) : undefined}
      onFocus={() => setFocusVisible(isFocusVisible())}
      onBlur={() => setFocusVisible(false)}
      style={({ pressed }) => [styles.item, pressed && styles.itemPressed, appearance.focusRing && styles.focusRing]}
    >
      {icon ? <Icon name={icon} color={appearance.icon} size={NAVIGATION_ICON_SIZE} /> : null}
      <Text
        style={selected ? styles.labelSelected : styles.labelDefault}
        numberOfLines={2}
        accessibilityElementsHidden
        importantForAccessibility="no"
      >
        {destination.label}
      </Text>
    </Pressable>
  );
}

/**
 * Phone bottom tab bar. Figma "Navigation / Mobile" (4:23092, used in Dashboard
 * 4:23314 / 4:23909), handoff "MobileNavigation" 4:25527.
 *
 * - Flat, presentational: the app shell maps routes → destinations and handles
 *   navigation (see src/features/shell/AppTabBar.tsx).
 * - Each destination keeps a 48 dp target; labels wrap to two lines at large font scale.
 * - Accessibility: tablist + tabs with `selected` state (aria-selected on web).
 * - Safe area: `insets.bottom` is added under the bar (home indicator).
 */
export function BottomNavigation({
  destinations,
  selectedKey,
  onSelect,
  onLongPress,
  insets,
  accessibilityLabel,
  testID,
}: BottomNavigationProps) {
  const theme = useTheme();
  const styles = getBottomNavigationStyles(theme);
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      style={[styles.bar, insets?.bottom ? { paddingBottom: theme.spacing[12] + insets.bottom } : null]}
    >
      {destinations.map((destination) => (
        <BottomNavigationItem
          key={destination.key}
          destination={destination}
          selected={destination.key === selectedKey}
          onSelect={onSelect}
          onLongPress={onLongPress}
        />
      ))}
    </View>
  );
}
