import type { ButtonKindTokens, ComponentTokens, GradientToken, SemanticColors } from '../themes/types';
import { borderWidth, radius, sizes, spacing } from './primitives';

/**
 * Component tokens alias semantic roles. They are derived from a theme's
 * semantic colours, so a new theme only has to supply SemanticColors.
 *
 * Button reference: Figma component set "Button" (node 4:22845),
 * variables button/fill · button/label · button/radius (999) · button/min-height (48).
 */
const brassGradient = (c: SemanticColors, end: string): GradientToken => ({
  // Figma: linear top→bottom, brass 0% → accent 21% → end 100%
  stops: [
    { offset: 0, color: c.action.brass },
    { offset: 0.21, color: c.action.accent },
    { offset: 1, color: end },
  ],
});

const flat = (
  background: string,
  label: string,
  extra?: Partial<ButtonKindTokens>,
): ButtonKindTokens => ({
  background,
  label,
  icon: label,
  borderColor: 'transparent',
  borderWidth: 0,
  innerShadow: null,
  ...extra,
});

export function createComponentTokens(c: SemanticColors): ComponentTokens {
  const innerShadow = `inset 0px 1px 2px 0px ${c.effect.highlight}`;
  return {
    button: {
      radius: radius.full,
      minHeight: sizes.touchTarget,
      gap: spacing[8],
      paddingHorizontal: spacing[16],
      paddingVertical: spacing[12],
      paddingLarge: spacing[16],
      iconSize: sizes.iconSmall,
      focusRingColor: c.feedback.focus,
      focusRingWidth: borderWidth.focusRing,
      kinds: {
        primary: flat('', c.text.onAction, {
          background: brassGradient(c, c.action.primary),
          innerShadow,
        }),
        primaryHover: flat('', c.text.onAction, {
          background: brassGradient(c, c.action.hover),
          innerShadow,
        }),
        primaryPressed: flat(c.action.primary, c.text.onAction, { innerShadow }),
        secondary: flat(c.surface.soft, c.text.primary),
        outline: flat(c.surface.default, c.text.primary, {
          borderColor: c.action.accent,
          borderWidth: borderWidth.hairline,
        }),
        ghost: flat('transparent', c.text.primary),
        destructive: flat(c.status.error, c.text.onStatus),
        success: flat(c.status.success, c.text.onStatus),
        disabled: flat(c.surface.soft, c.text.secondary),
      },
    },
    card: {
      radius: radius[20], // Figma variable card/radius = 20
      fill: c.surface.default, // Figma variable card/fill
      border: c.border.subtle,
      padding: spacing[16],
    },
  };
}
