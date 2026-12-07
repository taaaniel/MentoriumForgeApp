import { StyleSheet } from 'react-native';

import type { Theme } from '../../../themes/types';
import type { ContentRowAppearanceInput } from './ListItem.types';

/**
 * Figma metrics on ListItem 4:23032 and SettingsItem 4:23016 that are not on
 * the spacing scale (no variable bound):
 * - vertical padding 14 px → PROPOSED TOKEN components.listItem.paddingVertical = 14
 * - text stack gap 5 px    → PROPOSED TOKEN components.listItem.gap = 5
 */
export const CONTENT_ROW_PADDING_VERTICAL = 14;
export const CONTENT_ROW_TEXT_GAP = 5;

/**
 * Leading icon box. Settings screen rows (13:2688 …) use 27 px glyphs, off the
 * icon scale (24 / 18). PROPOSED TOKEN sizes.iconLarge = 27 (or snap to 24).
 */
export const CONTENT_ROW_LEADING_SIZE = 27;

export type ContentRowAppearanceKey = 'default' | 'selected' | 'disabled';

export interface ContentRowAppearance {
  readonly key: ContentRowAppearanceKey;
  readonly background: string;
  readonly border: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly description: string;
  readonly chevron: string;
  /** Apply theme.opacity.pressed (provisional) while pressed. */
  readonly pressed: boolean;
  /** Draw the feedback.focus ring (keyboard focus only). */
  readonly focusRing: boolean;
}

/**
 * Pure mapping from state to tokens (Figma variables on 4:23032 / 4:23016):
 *
 * - Default: card/fill, border.subtle; eyebrow action.accent, title text.primary,
 *   description text.secondary; chevron action.accent (SVG stroke of 13:614).
 * - Selected: PROVISIONAL — no Figma variant. surface.soft fill (same rule as
 *   Checkbox / RadioButton "Selected"); exposed as accessibilityState.selected.
 * - Disabled: PROVISIONAL — no Figma variant. All texts and chevron text.secondary
 *   (same rule as the selection controls' Disabled), fill unchanged.
 * - Pressed: PROVISIONAL — opacity.pressed; no Figma pressed state.
 * - Focus ring: feedback.focus, same as Button 4:22824.
 */
export function resolveContentRowAppearance(
  input: ContentRowAppearanceInput,
  theme: Theme,
): ContentRowAppearance {
  const c = theme.colors;
  const card = theme.components.card;
  if (input.disabled) {
    return {
      key: 'disabled',
      background: card.fill,
      border: card.border,
      eyebrow: c.text.secondary,
      title: c.text.secondary,
      description: c.text.secondary,
      chevron: c.text.secondary,
      pressed: false,
      focusRing: false,
    };
  }
  return {
    key: input.selected ? 'selected' : 'default',
    background: input.selected ? c.surface.soft : card.fill,
    border: card.border,
    eyebrow: c.action.accent,
    title: c.text.primary,
    description: c.text.secondary,
    chevron: c.action.accent,
    pressed: input.pressed,
    focusRing: input.focusVisible,
  };
}

function createAppearanceStyles(theme: Theme, key: ContentRowAppearanceKey) {
  const a = resolveContentRowAppearance(
    { selected: key === 'selected', disabled: key === 'disabled', pressed: false, focusVisible: false },
    theme,
  );
  return StyleSheet.create({
    container: { backgroundColor: a.background, borderColor: a.border },
    eyebrow: { color: a.eyebrow },
    title: { color: a.title },
    description: { color: a.description },
  });
}

export type ContentRowAppearanceStyles = ReturnType<typeof createAppearanceStyles>;

/**
 * Pure style factory shared by ListItem and SettingsItem. Every value comes
 * from `theme`, except the off-scale Figma metrics above.
 */
export function createContentRowStyles(theme: Theme) {
  const card = theme.components.card;
  const base = StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'stretch',
      gap: theme.spacing[12],
      minHeight: theme.sizes.touchTarget,
      paddingHorizontal: card.padding,
      paddingVertical: CONTENT_ROW_PADDING_VERTICAL,
      borderRadius: card.radius,
      borderWidth: theme.borderWidth.hairline,
    },
    pressed: {
      opacity: theme.opacity.pressed,
    },
    focusRing: {
      outlineColor: theme.colors.feedback.focus,
      outlineWidth: theme.borderWidth.focusRing,
      outlineStyle: 'solid',
    },
    leading: {
      width: CONTENT_ROW_LEADING_SIZE,
      height: CONTENT_ROW_LEADING_SIZE,
      alignItems: 'center',
      justifyContent: 'center',
    },
    texts: {
      flex: 1,
      minWidth: 0,
      gap: CONTENT_ROW_TEXT_GAP,
    },
    // Figma "MF / Label Small".
    eyebrow: { ...theme.typography.labelSmall },
    // Figma "MF / Title Medium".
    title: { ...theme.typography.titleMedium },
    // Figma "MF / Body Small".
    description: { ...theme.typography.bodySmall },
    control: {
      flexShrink: 0,
    },
  });

  const appearances: Record<ContentRowAppearanceKey, ContentRowAppearanceStyles> = {
    default: createAppearanceStyles(theme, 'default'),
    selected: createAppearanceStyles(theme, 'selected'),
    disabled: createAppearanceStyles(theme, 'disabled'),
  };

  return { ...base, appearances, chevronSize: theme.sizes.iconSmall };
}

export type ContentRowStyles = ReturnType<typeof createContentRowStyles>;

const cache = new WeakMap<Theme, ContentRowStyles>();

/** Memoised per theme object so every row shares one StyleSheet. */
export function getContentRowStyles(theme: Theme): ContentRowStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createContentRowStyles(theme);
  cache.set(theme, styles);
  return styles;
}
