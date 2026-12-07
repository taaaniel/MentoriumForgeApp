import { StyleSheet } from 'react-native';

import type { Theme } from '../../../themes/types';
import type { ProgressBarAppearanceInput } from './ProgressBar.types';

/** Container corner radius of ProgressBar 4:22948 (10); not in the radius scale — proposed token. */
export const PROGRESS_BAR_RADIUS = 10;

export interface ProgressBarAppearance {
  readonly key: 'default' | 'complete';
  /** Clamped value used for accessibility. */
  readonly now: number;
  /** Fill ratio 0..1. */
  readonly ratio: number;
  readonly fillColor: string;
  readonly trackColor: string;
}

/**
 * Pure mapping (Figma 4:22942 Default / 4:22945 Complete):
 * fill action/accent until value reaches max, then status/success; track surface/soft.
 * A degenerate range (max <= min) is treated as complete only when value >= max.
 */
export function resolveProgressBarAppearance(input: ProgressBarAppearanceInput, theme: Theme): ProgressBarAppearance {
  const { min, max } = input;
  const now = Math.min(Math.max(input.value, min), Math.max(max, min));
  const span = max - min;
  const ratio = span > 0 ? (now - min) / span : now >= max ? 1 : 0;
  const complete = ratio >= 1;
  return {
    key: complete ? 'complete' : 'default',
    now,
    ratio,
    fillColor: complete ? theme.colors.status.success : theme.colors.action.accent,
    trackColor: theme.colors.surface.soft,
  };
}

/** Pure style factory — every colour comes from `theme`. */
export function createProgressBarStyles(theme: Theme) {
  const c = theme.colors;
  return StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'stretch',
      paddingHorizontal: theme.spacing[12],
      paddingVertical: theme.spacing[8],
      borderRadius: PROGRESS_BAR_RADIUS,
      borderWidth: theme.borderWidth.hairline,
      borderColor: c.border.subtle,
      backgroundColor: c.surface.default,
    },
    track: {
      // Figma track is 104 px inside the frame; here it fills the container width.
      flexGrow: 1,
      height: theme.spacing[8],
      borderRadius: theme.radius[4],
      overflow: 'hidden',
      backgroundColor: c.surface.soft,
    },
    fill: {
      height: theme.spacing[8],
      borderRadius: theme.radius[4],
    },
    fillDefault: { backgroundColor: c.action.accent },
    fillComplete: { backgroundColor: c.status.success },
  });
}

export type ProgressBarStyles = ReturnType<typeof createProgressBarStyles>;

const cache = new WeakMap<Theme, ProgressBarStyles>();

export function getProgressBarStyles(theme: Theme): ProgressBarStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createProgressBarStyles(theme);
  cache.set(theme, styles);
  return styles;
}
