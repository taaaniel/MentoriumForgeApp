import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { Icon } from '../../../icons/Icon';
import { useTheme } from '../../../themes/ThemeProvider';
import { isFocusVisible, isRegisteredIcon } from '../BottomNavigation/navigationShared';
import {
  getNavigationRailStyles,
  RAIL_ICON_SIZE,
  resolveNavigationRailItemAppearance,
} from './NavigationRail.styles';
import type { NavigationDestination, NavigationRailProps } from './NavigationRail.types';

interface ItemProps {
  readonly destination: NavigationDestination;
  readonly selected: boolean;
  readonly onSelect: (key: string) => void;
  readonly onLongPress?: (key: string) => void;
}

function NavigationRailItem({ destination, selected, onSelect, onLongPress }: ItemProps) {
  const theme = useTheme();
  const styles = getNavigationRailStyles(theme);
  const [focusVisible, setFocusVisible] = useState(false);
  const appearance = resolveNavigationRailItemAppearance({ selected, focusVisible }, theme);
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
      style={({ pressed }) => [
        styles.item,
        selected && styles.itemSelected,
        pressed && styles.itemPressed,
        appearance.focusRing && styles.focusRing,
      ]}
    >
      {icon ? <Icon name={icon} color={appearance.icon} size={RAIL_ICON_SIZE} /> : null}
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
 * Tablet navigation rail. Figma "Navigation / Tablet" (Menu=Zwinięte) 4:23203,
 * handoff "NavigationRail" 4:25545 — "use on medium layouts; not a stretched
 * mobile bar; expose current route and focus styling".
 *
 * Deviation (pending design confirmation): Figma's collapsed rail is icon-only;
 * here every destination also shows its label (Caption) under the glyph so names
 * stay visible (handoff "keep names and actions visible") and the rail works
 * while some glyphs are not yet in the icon registry.
 * The expand/collapse toggle (38:339) is not implemented — the expanded sidebar
 * belongs to the future desktop layout.
 */
export function NavigationRail({
  destinations,
  selectedKey,
  onSelect,
  onLongPress,
  header,
  insets,
  accessibilityLabel,
  testID,
}: NavigationRailProps) {
  const theme = useTheme();
  const styles = getNavigationRailStyles(theme);
  const padding = {
    paddingTop: theme.spacing[12] + (insets?.top ?? 0),
    paddingBottom: theme.spacing[12] + (insets?.bottom ?? 0),
  };
  const leftInset = insets?.left ?? 0;
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      style={[styles.rail, padding, leftInset > 0 ? { width: styles.rail.width + leftInset, paddingLeft: styles.rail.paddingHorizontal + leftInset } : null]}
    >
      {header ? <View style={styles.brand}>{header}</View> : null}
      {destinations.map((destination) => (
        <NavigationRailItem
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
