import { StyleSheet } from 'react-native';

import type { Theme } from '../../../themes/types';
import type { SelectionControlAppearanceInput, SelectionControlGlyphs } from './Checkbox.types';

/**
 * Corner radius of the selection-control row. Figma hard-codes 10 px on
 * Checkbox 4:22897, RadioButton 4:22909, Switch 4:22921 and Skeleton 4:22969
 * (no variable bound, and 10 is off the radius scale 4 · 8 · 12 …).
 * PROPOSED TOKEN: components.selectionControl.radius = 10 (pending design confirmation).
 */
export const SELECTION_CONTROL_RADIUS = 10;

/**
 * Checkbox indicator glyphs, copied from Figma text layers 4:22889 (☐) and
 * 4:22892 (☑). U+FE0E forces text (not emoji) presentation so the glyph takes
 * the token colour on iOS and Android.
 */
export const CHECKBOX_GLYPHS: SelectionControlGlyphs = { off: '☐', on: '☑︎' };

export type SelectionControlAppearanceKey = 'default' | 'selected' | 'disabled';

export interface SelectionControlAppearance {
  readonly key: SelectionControlAppearanceKey;
  readonly background: string;
  readonly border: string;
  readonly indicator: string;
  readonly label: string;
  /** Draw the feedback.focus ring (keyboard focus only). */
  readonly focusRing: boolean;
}

/**
 * Pure mapping from state to semantic colour tokens (Figma variables on 4:22897):
 *
 * - Default:  surface.default, indicator action.accent
 * - Selected: surface.soft,    indicator action.accent
 * - Disabled: surface.default, indicator text.secondary (Figma has no
 *   "disabled + selected" variant; the glyph still reflects the value).
 * - Label is text.primary in every state, border is border.subtle in every state.
 * - Focus ring: not drawn in these Figma sets; reuses feedback.focus like Button 4:22824.
 */
export function resolveSelectionControlAppearance(
  input: SelectionControlAppearanceInput,
  theme: Theme,
): SelectionControlAppearance {
  const c = theme.colors;
  const shared = { border: c.border.subtle, label: c.text.primary };
  if (input.disabled) {
    return { ...shared, key: 'disabled', background: c.surface.default, indicator: c.text.secondary, focusRing: false };
  }
  const focusRing = input.focusVisible;
  if (input.selected) {
    return { ...shared, key: 'selected', background: c.surface.soft, indicator: c.action.accent, focusRing };
  }
  return { ...shared, key: 'default', background: c.surface.default, indicator: c.action.accent, focusRing };
}

function createAppearanceStyles(appearance: SelectionControlAppearance) {
  return StyleSheet.create({
    container: { backgroundColor: appearance.background, borderColor: appearance.border },
    indicator: { color: appearance.indicator },
    label: { color: appearance.label },
  });
}

export type SelectionControlAppearanceStyles = ReturnType<typeof createAppearanceStyles>;

/**
 * Pure style factory shared by Checkbox, RadioButton and Switch (identical
 * Figma anatomy). Every value comes from `theme`, except the radius above.
 */
export function createSelectionControlStyles(theme: Theme) {
  const base = StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: theme.spacing[8],
      minHeight: theme.sizes.touchTarget,
      // 48 dp target even without a label (e.g. Switch in SettingsItem, DS-QA-05).
      minWidth: theme.sizes.touchTarget,
      paddingHorizontal: theme.spacing[12],
      paddingVertical: theme.spacing[8],
      borderRadius: SELECTION_CONTROL_RADIUS,
      borderWidth: theme.borderWidth.hairline,
    },
    // Label-less control: centre the glyph inside the 48 dp minimum width.
    indicatorOnly: {
      justifyContent: 'center',
    },
    fullWidth: {
      alignSelf: 'stretch',
    },
    focusRing: {
      outlineColor: theme.colors.feedback.focus,
      outlineWidth: theme.borderWidth.focusRing,
      outlineStyle: 'solid',
    },
    // Figma "MF / Label Medium" on the glyph layer.
    indicator: {
      ...theme.typography.labelMedium,
    },
    // Figma "MF / Label Small" on the label layer.
    label: {
      ...theme.typography.labelSmall,
      flexShrink: 1,
    },
  });

  const states = (key: SelectionControlAppearanceKey, selected: boolean) =>
    createAppearanceStyles(
      resolveSelectionControlAppearance({ selected, disabled: key === 'disabled', focusVisible: false }, theme),
    );

  const appearances: Record<SelectionControlAppearanceKey, SelectionControlAppearanceStyles> = {
    default: states('default', false),
    selected: states('selected', true),
    disabled: states('disabled', false),
  };

  return { ...base, appearances };
}

export type SelectionControlStyles = ReturnType<typeof createSelectionControlStyles>;

const cache = new WeakMap<Theme, SelectionControlStyles>();

/** Memoised per theme object so every selection control shares one StyleSheet. */
export function getSelectionControlStyles(theme: Theme): SelectionControlStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createSelectionControlStyles(theme);
  cache.set(theme, styles);
  return styles;
}
