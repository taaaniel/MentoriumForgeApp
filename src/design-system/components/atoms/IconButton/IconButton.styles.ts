import { StyleSheet } from 'react-native';

import type { GradientToken, Theme } from '../../../themes/types';
import type { IconButtonAppearanceInput, IconButtonSize } from './IconButton.types';

/**
 * Figma metrics without a matching token yet (proposed tokens, see the
 * implementation report). Kept here, not in the component, until the lead
 * promotes them to `theme.components.iconButton`.
 */
/** Corner radius of the IconButton set 4:22957 (also Badge/Chip/ProgressBar); not in the radius scale. */
export const ICON_BUTTON_SQUARE_RADIUS = 10;
/** IconButton / mic 13:765 outer size. */
export const ICON_BUTTON_LARGE_SIZE = 68;
/** Glyph frame sizes from Figma: 23 px in 48 px controls, 32 px in the 68 px mic control. */
export const ICON_BUTTON_GLYPH_SIZE: Readonly<Record<IconButtonSize, number>> = {
  medium: 23,
  large: 32,
};

export interface IconButtonKindTokens {
  readonly background: string | GradientToken;
  readonly borderColor: string;
  readonly glyph: string;
  /** Inner highlight (inset shadow) — primary only. */
  readonly innerShadow: string | null;
  /** Outer drop shadow — primary only. */
  readonly dropShadow: string | null;
}

export type IconButtonAppearanceKey =
  | 'default'
  | 'primary'
  | 'outlineAccent'
  | 'outlineError'
  | 'outlineSuccess'
  | 'disabled';

/**
 * Token table derived from semantic roles and the Button component tokens.
 * - default / disabled: IconButton set 4:22951 / 4:22955.
 * - primary: reuses `button.kinds.primary` gradient, label colour and inner highlight
 *   (identical values in 13:761). Border uses `action.brass` because Figma's `gold`
 *   (#D5A452 in light) has no semantic role in the light theme — proposed token.
 *   Drop shadow uses `elevation[2]`; Figma draws 0 3 3.5 rgba(112,64,21,0.14) — proposed token.
 * - outline tones: 13:769 (error), 13:773 / 13:781 (accent), 13:777 (success).
 */
export function createIconButtonTokens(theme: Theme): Readonly<Record<IconButtonAppearanceKey, IconButtonKindTokens>> {
  const c = theme.colors;
  const primary = theme.components.button.kinds.primary;
  const outline = (borderColor: string): IconButtonKindTokens => ({
    background: c.surface.default,
    borderColor,
    glyph: borderColor,
    innerShadow: null,
    dropShadow: null,
  });
  return {
    default: {
      background: c.surface.default,
      borderColor: c.border.subtle,
      glyph: c.action.accent,
      innerShadow: null,
      dropShadow: null,
    },
    primary: {
      background: primary.background,
      borderColor: c.action.brass,
      glyph: primary.icon,
      innerShadow: primary.innerShadow,
      dropShadow: theme.elevation[2],
    },
    outlineAccent: outline(c.action.accent),
    outlineError: outline(c.status.error),
    outlineSuccess: outline(c.status.success),
    disabled: {
      background: c.surface.default,
      borderColor: c.border.subtle,
      glyph: c.text.secondary,
      innerShadow: null,
      dropShadow: null,
    },
  };
}

export interface IconButtonAppearance {
  readonly key: IconButtonAppearanceKey;
  readonly tokens: IconButtonKindTokens;
  /** Figma "Focused" (4:22953): border switches to feedback.focus. Default kind only. */
  readonly focusBorder: boolean;
  /**
   * Primary/outline have no Focused variant in Figma; they reuse the Button focus
   * ring (feedback.focus outline, 3 px — Button 4:22824) so focus stays visible on
   * gradient and toned borders.
   */
  readonly focusRing: boolean;
}

export function isGradientToken(value: IconButtonKindTokens['background']): value is GradientToken {
  return typeof value !== 'string';
}

const tokenCache = new WeakMap<Theme, Readonly<Record<IconButtonAppearanceKey, IconButtonKindTokens>>>();

export function getIconButtonTokens(theme: Theme) {
  const cached = tokenCache.get(theme);
  if (cached) return cached;
  const tokens = createIconButtonTokens(theme);
  tokenCache.set(theme, tokens);
  return tokens;
}

/**
 * Pure mapping from props + interaction to tokens.
 * Disabled always wins (4:22955 tokens for every kind; Figma only draws the
 * default kind disabled) and never shows focus.
 */
export function resolveIconButtonAppearance(input: IconButtonAppearanceInput, theme: Theme): IconButtonAppearance {
  const tokens = getIconButtonTokens(theme);
  if (input.disabled) {
    return { key: 'disabled', tokens: tokens.disabled, focusBorder: false, focusRing: false };
  }
  const focused = input.focusVisible || input.interaction === 'focused';
  let key: IconButtonAppearanceKey;
  if (input.kind === 'outline') {
    key = input.tone === 'error' ? 'outlineError' : input.tone === 'success' ? 'outlineSuccess' : 'outlineAccent';
  } else {
    key = input.kind;
  }
  const isDefault = input.kind === 'default';
  return {
    key,
    tokens: tokens[key],
    focusBorder: focused && isDefault,
    focusRing: focused && !isDefault,
  };
}

function createAppearanceStyles(t: IconButtonKindTokens) {
  return StyleSheet.create({
    container: {
      backgroundColor: isGradientToken(t.background) ? 'transparent' : t.background,
      borderColor: t.borderColor,
      ...(t.dropShadow === null ? null : { boxShadow: t.dropShadow }),
    },
    highlight: t.innerShadow === null ? {} : { boxShadow: t.innerShadow },
  });
}

export type IconButtonAppearanceStyles = ReturnType<typeof createAppearanceStyles>;

/** Pure style factory — every colour comes from `theme`. */
export function createIconButtonStyles(theme: Theme) {
  const button = theme.components.button;
  const base = StyleSheet.create({
    container: {
      alignItems: 'center',
      justifyContent: 'center',
      width: theme.sizes.touchTarget,
      height: theme.sizes.touchTarget,
      borderWidth: theme.borderWidth.hairline,
    },
    square: {
      borderRadius: ICON_BUTTON_SQUARE_RADIUS,
    },
    circle: {
      borderRadius: theme.radius.full,
    },
    large: {
      width: ICON_BUTTON_LARGE_SIZE,
      height: ICON_BUTTON_LARGE_SIZE,
    },
    focusBorder: {
      borderColor: theme.colors.feedback.focus,
    },
    focusRing: {
      outlineColor: button.focusRingColor,
      outlineWidth: button.focusRingWidth,
      outlineStyle: 'solid',
    },
    layer: {
      ...StyleSheet.absoluteFill,
      borderRadius: theme.radius.full,
      overflow: 'hidden',
      pointerEvents: 'none',
    },
    // Above the absolute gradient/highlight layers (web paints positioned boxes over in-flow ones).
    glyph: {
      position: 'relative',
      zIndex: 1,
      pointerEvents: 'none',
    },
  });

  const tokens = getIconButtonTokens(theme);
  const appearances: Record<IconButtonAppearanceKey, IconButtonAppearanceStyles> = {
    default: createAppearanceStyles(tokens.default),
    primary: createAppearanceStyles(tokens.primary),
    outlineAccent: createAppearanceStyles(tokens.outlineAccent),
    outlineError: createAppearanceStyles(tokens.outlineError),
    outlineSuccess: createAppearanceStyles(tokens.outlineSuccess),
    disabled: createAppearanceStyles(tokens.disabled),
  };

  return { ...base, appearances };
}

export type IconButtonStyles = ReturnType<typeof createIconButtonStyles>;

const styleCache = new WeakMap<Theme, IconButtonStyles>();

export function getIconButtonStyles(theme: Theme): IconButtonStyles {
  const cached = styleCache.get(theme);
  if (cached) return cached;
  const styles = createIconButtonStyles(theme);
  styleCache.set(theme, styles);
  return styles;
}
