import { StyleSheet } from 'react-native';

import type { ButtonKindTokens, ButtonTokens, GradientToken, Theme } from '../../../themes/types';
import type { ButtonAppearanceInput } from './Button.types';

/** Keys of `theme.components.button.kinds`. */
export type ButtonAppearanceKey = keyof ButtonTokens['kinds'];

export interface ButtonAppearance {
  readonly key: ButtonAppearanceKey;
  readonly tokens: ButtonKindTokens;
  /** Draw the feedback.focus ring (Figma "Focused" variant 4:22824). */
  readonly focusRing: boolean;
}

export function isGradientToken(value: ButtonKindTokens['background']): value is GradientToken {
  return typeof value !== 'string';
}

/**
 * Pure mapping from props + interaction to component tokens.
 *
 * - Disabled and Offline share the disabled tokens (Figma 4:22827 / 4:22833).
 * - Success status overrides the kind (Figma 4:22836).
 * - Only Primary has Hover (4:22818) and Pressed (4:22821) visuals in Figma;
 *   other kinds keep their resting tokens rather than inventing states.
 * - Loading keeps the resting tokens and ignores hover/pressed, since presses are blocked.
 * - The focus ring is independent of hover/pressed, so it stays visible while pressing.
 */
export function resolveButtonAppearance(input: ButtonAppearanceInput, theme: Theme): ButtonAppearance {
  const kinds = theme.components.button.kinds;
  const pick = (key: ButtonAppearanceKey, focusRing: boolean): ButtonAppearance => ({
    key,
    tokens: kinds[key],
    focusRing,
  });

  if (input.disabled || input.offline) {
    return pick('disabled', false);
  }
  const focusRing = input.focusVisible || input.interaction === 'focused';
  if (input.status === 'success') {
    return pick('success', focusRing);
  }
  if (input.kind === 'primary' && !input.loading) {
    if (input.interaction === 'hover') return pick('primaryHover', focusRing);
    if (input.interaction === 'pressed') return pick('primaryPressed', focusRing);
  }
  return pick(input.kind, focusRing);
}

/**
 * Intrinsic size of `<ActivityIndicator size="small" />` on iOS, Android and
 * react-native-web. Platform metric, not a design token.
 */
export const ACTIVITY_INDICATOR_SMALL_SIZE = 20;

function createKindStyles(kind: ButtonKindTokens) {
  return StyleSheet.create({
    container: {
      // Gradients are painted by an SVG layer; the container stays transparent.
      backgroundColor: isGradientToken(kind.background) ? 'transparent' : kind.background,
      borderColor: kind.borderColor,
      borderWidth: kind.borderWidth,
    },
    highlight: kind.innerShadow === null ? {} : { boxShadow: kind.innerShadow },
    label: { color: kind.label },
  });
}

export type ButtonKindStyles = ReturnType<typeof createKindStyles>;

/**
 * Pure style factory. Every value comes from `theme` — no literals for colour,
 * spacing or typography.
 */
export function createButtonStyles(theme: Theme) {
  const t = theme.components.button;
  const base = StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: t.gap,
      minHeight: t.minHeight,
      borderRadius: t.radius,
      paddingHorizontal: t.paddingHorizontal,
      paddingVertical: t.paddingVertical,
    },
    containerLarge: {
      // Longhands: a `padding` shorthand would lose to `container.paddingVertical`.
      paddingHorizontal: t.paddingLarge,
      paddingVertical: t.paddingLarge,
    },
    fullWidth: {
      alignSelf: 'stretch',
    },
    focusRing: {
      // Outline is drawn outside the box and does not shift layout.
      outlineColor: t.focusRingColor,
      outlineWidth: t.focusRingWidth,
      outlineStyle: 'solid',
    },
    layer: {
      ...StyleSheet.absoluteFill,
      borderRadius: t.radius,
      overflow: 'hidden',
      pointerEvents: 'none',
    },
    label: {
      ...theme.typography.labelMedium,
      flexShrink: 1,
      textAlign: 'center',
    },
    labelLarge: {
      ...theme.typography.labelLarge,
    },
    accessory: {
      width: t.iconSize,
      height: t.iconSize,
      alignItems: 'center',
      justifyContent: 'center',
    },
    hiddenDescription: {
      display: 'none',
    },
    spinner: {
      // Fit the platform "small" ActivityIndicator into the icon slot.
      transform: [{ scale: t.iconSize / ACTIVITY_INDICATOR_SMALL_SIZE }],
    },
  });

  const kinds: Record<ButtonAppearanceKey, ButtonKindStyles> = {
    primary: createKindStyles(t.kinds.primary),
    primaryHover: createKindStyles(t.kinds.primaryHover),
    primaryPressed: createKindStyles(t.kinds.primaryPressed),
    secondary: createKindStyles(t.kinds.secondary),
    outline: createKindStyles(t.kinds.outline),
    ghost: createKindStyles(t.kinds.ghost),
    destructive: createKindStyles(t.kinds.destructive),
    success: createKindStyles(t.kinds.success),
    disabled: createKindStyles(t.kinds.disabled),
  };

  return { ...base, kinds, iconSize: t.iconSize };
}

export type ButtonStyles = ReturnType<typeof createButtonStyles>;

const cache = new WeakMap<Theme, ButtonStyles>();

/** Memoised per theme object so every Button instance shares one StyleSheet. */
export function getButtonStyles(theme: Theme): ButtonStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createButtonStyles(theme);
  cache.set(theme, styles);
  return styles;
}
