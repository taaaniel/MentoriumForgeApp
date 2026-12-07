import { StyleSheet } from 'react-native';

import type { Theme } from '../../../themes/types';
import type { NavigationItemAppearanceInput } from './NavigationRail.types';

/**
 * Metrics from Figma "Navigation / Tablet" (Zwinięte) 4:23203, handoff 4:25545.
 * PROPOSED TOKENS (pending design confirmation):
 * - navigation.rail.width = 76 (px 10 + 56 item)
 * - navigation.rail.paddingHorizontal = 10, gap = 6
 * - navigation.rail.icon = 22
 * - brand lockup height 118 (38:343)
 */
export const RAIL_WIDTH = 76;
export const RAIL_PADDING_HORIZONTAL = 10;
export const RAIL_GAP = 6;
export const RAIL_ICON_SIZE = 22;
export const RAIL_BRAND_HEIGHT = 118;

export interface NavigationRailItemAppearance {
  readonly key: 'default' | 'selected';
  readonly background: string | null;
  readonly icon: string;
  readonly label: string;
  readonly focusRing: boolean;
}

/**
 * Pure state → token mapping. Figma: rail fill navigation/base; selected
 * destination fill action/primary with ivory glyph (38:345); other glyphs ivory
 * on teal. Ivory is mapped to text/onTeal (default) and text/onAction (on the
 * selected fill) so the dark theme keeps contrast on the brass fill.
 */
export function resolveNavigationRailItemAppearance(
  input: NavigationItemAppearanceInput,
  theme: Theme,
): NavigationRailItemAppearance {
  const c = theme.colors;
  return {
    key: input.selected ? 'selected' : 'default',
    background: input.selected ? c.action.primary : null,
    icon: input.selected ? c.text.onAction : c.text.onTeal,
    label: input.selected ? c.text.onAction : c.text.onTeal,
    focusRing: input.focusVisible,
  };
}

export function createNavigationRailStyles(theme: Theme) {
  const c = theme.colors;
  const selected = resolveNavigationRailItemAppearance({ selected: true, focusVisible: false }, theme);
  const idle = resolveNavigationRailItemAppearance({ selected: false, focusVisible: false }, theme);
  return StyleSheet.create({
    rail: {
      width: RAIL_WIDTH,
      flexGrow: 0,
      flexShrink: 0,
      alignItems: 'stretch',
      gap: RAIL_GAP,
      paddingHorizontal: RAIL_PADDING_HORIZONTAL,
      paddingVertical: theme.spacing[12],
      backgroundColor: c.navigation.base,
    },
    brand: {
      minHeight: RAIL_BRAND_HEIGHT,
      alignItems: 'center',
      justifyContent: 'center',
    },
    item: {
      minHeight: theme.sizes.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing[4],
      paddingVertical: theme.spacing[8],
      paddingHorizontal: theme.spacing[4],
      borderRadius: theme.radius[12],
    },
    itemSelected: { backgroundColor: selected.background ?? undefined },
    itemPressed: { opacity: theme.opacity.pressed },
    focusRing: {
      outlineColor: c.effect.highlight,
      outlineWidth: theme.borderWidth.focus,
      outlineStyle: 'solid',
    },
    labelSelected: {
      ...theme.typography.labelSmall,
      color: selected.label,
      textAlign: 'center',
    },
    labelDefault: {
      ...theme.typography.caption,
      color: idle.label,
      textAlign: 'center',
    },
  });
}

export type NavigationRailStyles = ReturnType<typeof createNavigationRailStyles>;

const cache = new WeakMap<Theme, NavigationRailStyles>();

export function getNavigationRailStyles(theme: Theme): NavigationRailStyles {
  let styles = cache.get(theme);
  if (!styles) {
    styles = createNavigationRailStyles(theme);
    cache.set(theme, styles);
  }
  return styles;
}
