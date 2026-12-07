import { StyleSheet } from 'react-native';

import type { Theme } from '../../../themes/types';
import type { NavigationItemAppearanceInput } from './BottomNavigation.types';

/**
 * Off-scale metrics read from Figma "Navigation / Mobile" (4:23092 in Dashboard 4:23314).
 * PROPOSED TOKENS (pending design confirmation):
 * - navigation.bar.topRadius = 18 (rounded-tl/tr 18; radius scale has 16/20)
 * - navigation.bar.height = 76, navigation.bar.paddingTop = 6 (pb 12 = spacing 12)
 * - navigation.item.gap = 3, navigation.item.padding = 3
 * - navigation.icon = 23
 * Figma drop shadow 0 -2 2 rgba(112,64,21,0.06) is not tokenised; the bar
 * relies on border/subtle until an upward elevation token exists.
 */
export const BOTTOM_NAV_TOP_RADIUS = 18;
export const BOTTOM_NAV_HEIGHT = 76;
export const BOTTOM_NAV_PADDING_TOP = 6;
export const BOTTOM_NAV_ITEM_GAP = 3;
export const BOTTOM_NAV_ITEM_PADDING = 3;
export const NAVIGATION_ICON_SIZE = 23;

export interface BottomNavigationItemAppearance {
  readonly key: 'default' | 'selected';
  readonly icon: string;
  readonly label: string;
  readonly focusRing: boolean;
}

/**
 * Pure state → token mapping (Figma 4:23093 selected "Start", 4:23097 default):
 * selected icon + label action/accent (Label Small, semibold);
 * default icon + label text/secondary (Caption, medium).
 */
export function resolveBottomNavigationItemAppearance(
  input: NavigationItemAppearanceInput,
  theme: Theme,
): BottomNavigationItemAppearance {
  const c = theme.colors;
  return {
    key: input.selected ? 'selected' : 'default',
    icon: input.selected ? c.action.accent : c.text.secondary,
    label: input.selected ? c.action.accent : c.text.secondary,
    focusRing: input.focusVisible,
  };
}

export function createBottomNavigationStyles(theme: Theme) {
  const c = theme.colors;
  return StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      minHeight: BOTTOM_NAV_HEIGHT,
      paddingTop: BOTTOM_NAV_PADDING_TOP,
      paddingBottom: theme.spacing[12],
      paddingHorizontal: theme.spacing[8],
      backgroundColor: c.surface.default,
      borderWidth: theme.borderWidth.hairline,
      borderBottomWidth: 0,
      borderColor: c.border.subtle,
      borderTopLeftRadius: BOTTOM_NAV_TOP_RADIUS,
      borderTopRightRadius: BOTTOM_NAV_TOP_RADIUS,
    },
    item: {
      flex: 1,
      minWidth: 0,
      minHeight: theme.sizes.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      gap: BOTTOM_NAV_ITEM_GAP,
      padding: BOTTOM_NAV_ITEM_PADDING,
      borderRadius: theme.radius[12],
    },
    itemPressed: { opacity: theme.opacity.pressed },
    focusRing: {
      outlineColor: theme.components.button.focusRingColor,
      outlineWidth: theme.borderWidth.focus,
      outlineStyle: 'solid',
    },
    labelSelected: {
      ...theme.typography.labelSmall,
      color: c.action.accent,
      textAlign: 'center',
    },
    labelDefault: {
      ...theme.typography.caption,
      color: c.text.secondary,
      textAlign: 'center',
    },
  });
}

export type BottomNavigationStyles = ReturnType<typeof createBottomNavigationStyles>;

const cache = new WeakMap<Theme, BottomNavigationStyles>();

export function getBottomNavigationStyles(theme: Theme): BottomNavigationStyles {
  let styles = cache.get(theme);
  if (!styles) {
    styles = createBottomNavigationStyles(theme);
    cache.set(theme, styles);
  }
  return styles;
}
