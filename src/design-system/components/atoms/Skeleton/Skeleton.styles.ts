import { StyleSheet } from 'react-native';

import type { Theme } from '../../../themes/types';
import { SELECTION_CONTROL_RADIUS } from '../Checkbox/Checkbox.styles';

/** Dash glyph copied from Figma text layer 4:22970. */
export const SKELETON_GLYPH = '—';

/**
 * Pulse half-cycle in ms. Figma defines no motion spec for Skeleton.
 * PROPOSED TOKEN: motion.duration.pulse = 800 (pending design approval).
 */
export const SKELETON_PULSE_DURATION = 800;

export interface SkeletonAppearance {
  readonly background: string;
  readonly border: string;
  readonly indicator: string;
  readonly label: string;
  /** Lowest opacity of the pulse (PROVISIONAL: reuses opacity.disabled). */
  readonly pulseMinOpacity: number;
}

/**
 * Pure mapping to semantic tokens (Figma variables on Skeleton 4:22969):
 * fill surface.soft, border border.subtle, dash action.accent, label text.primary.
 */
export function resolveSkeletonAppearance(theme: Theme): SkeletonAppearance {
  const c = theme.colors;
  return {
    background: c.surface.soft,
    border: c.border.subtle,
    indicator: c.action.accent,
    label: c.text.primary,
    pulseMinOpacity: theme.opacity.disabled,
  };
}

/** Pure style factory; every value comes from `theme` except the shared 10 px radius. */
export function createSkeletonStyles(theme: Theme) {
  const a = resolveSkeletonAppearance(theme);
  return StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: theme.spacing[8],
      paddingHorizontal: theme.spacing[12],
      paddingVertical: theme.spacing[8],
      borderRadius: SELECTION_CONTROL_RADIUS,
      borderWidth: theme.borderWidth.hairline,
      borderColor: a.border,
      backgroundColor: a.background,
    },
    fullWidth: {
      alignSelf: 'stretch',
    },
    // Figma "MF / Label Medium" on the dash layer.
    indicator: {
      ...theme.typography.labelMedium,
      color: a.indicator,
    },
    // Figma "MF / Label Small" on the label layer.
    label: {
      ...theme.typography.labelSmall,
      color: a.label,
      flexShrink: 1,
    },
  });
}

export type SkeletonStyles = ReturnType<typeof createSkeletonStyles>;

const cache = new WeakMap<Theme, SkeletonStyles>();

/** Memoised per theme object. */
export function getSkeletonStyles(theme: Theme): SkeletonStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createSkeletonStyles(theme);
  cache.set(theme, styles);
  return styles;
}
