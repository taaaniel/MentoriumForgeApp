import { StyleSheet } from 'react-native';

import type { Theme } from '../../../themes/types';
import type { ChipAppearanceInput } from './Chip.types';

/** Corner radius of Chip 4:22966 (10); not in the radius scale — proposed token. */
export const CHIP_RADIUS = 10;

export interface ChipAppearance {
  readonly key: 'default' | 'selected';
  readonly background: string;
  readonly borderColor: string;
  readonly label: string;
  readonly marker: string;
  /** Focus ring (Button tokens). Figma has no focused Chip variant. */
  readonly focusRing: boolean;
}

/**
 * Pure mapping from state to tokens (Figma 4:22960 / 4:22963):
 * - default: fill surface/default
 * - selected: fill surface/soft + "✓" marker in action/accent
 * Border border/subtle and label text/primary in both states.
 */
export function resolveChipAppearance(input: ChipAppearanceInput, theme: Theme): ChipAppearance {
  const c = theme.colors;
  return {
    key: input.selected ? 'selected' : 'default',
    background: input.selected ? c.surface.soft : c.surface.default,
    borderColor: c.border.subtle,
    label: c.text.primary,
    marker: c.action.accent,
    focusRing: input.focused,
  };
}

/** Pure style factory — every colour comes from `theme`. */
export function createChipStyles(theme: Theme) {
  const button = theme.components.button;
  const tokens = {
    default: resolveChipAppearance({ selected: false, focused: false }, theme),
    selected: resolveChipAppearance({ selected: true, focused: false }, theme),
  };
  return StyleSheet.create({
    /** Invisible hit area: 48 dp minimum target around the 38 dp visual chip (handoff 4:25203). */
    target: {
      alignSelf: 'flex-start',
      maxWidth: '100%',
      minHeight: theme.sizes.touchTarget,
      minWidth: theme.sizes.touchTarget,
      justifyContent: 'center',
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing[8],
      paddingHorizontal: theme.spacing[12],
      paddingVertical: theme.spacing[8],
      borderRadius: CHIP_RADIUS,
      borderWidth: theme.borderWidth.hairline,
      borderColor: tokens.default.borderColor,
    },
    chipDefault: { backgroundColor: tokens.default.background },
    chipSelected: { backgroundColor: tokens.selected.background },
    focusRing: {
      outlineColor: button.focusRingColor,
      outlineWidth: button.focusRingWidth,
      outlineStyle: 'solid',
    },
    marker: {
      ...theme.typography.labelMedium,
      color: tokens.selected.marker,
    },
    label: {
      ...theme.typography.labelSmall,
      color: tokens.default.label,
      flexShrink: 1,
    },
  });
}

export type ChipStyles = ReturnType<typeof createChipStyles>;

const cache = new WeakMap<Theme, ChipStyles>();

export function getChipStyles(theme: Theme): ChipStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createChipStyles(theme);
  cache.set(theme, styles);
  return styles;
}
