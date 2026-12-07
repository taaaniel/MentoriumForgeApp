import { StyleSheet } from 'react-native';

import type { Theme } from '../../../themes/types';
import type { InputAppearanceInput } from './Input.types';

/**
 * Field corner radius. Figma hard-codes 12 px on the "Field" layer of every
 * Input variant (4:22851 …) with no variable bound; 12 is on the radius scale.
 * PROPOSED TOKEN: components.input.radius = radius[12].
 */
export const INPUT_FIELD_RADIUS = 12;

/** Field background per state. */
export type InputFieldKey = 'default' | 'focused' | 'error' | 'errorFocused' | 'disabled';
/** Helper text colour per status. */
export type InputHelperKey = 'neutral' | 'error' | 'success';

export interface InputAppearance {
  readonly fieldKey: InputFieldKey;
  readonly helperKey: InputHelperKey;
  readonly label: string;
  readonly value: string;
  readonly placeholder: string;
  readonly fieldBackground: string;
  readonly border: string;
  readonly borderWidth: number;
  readonly helper: string;
  /** Whether the TextInput accepts edits. */
  readonly editable: boolean;
}

/**
 * Pure mapping from state to semantic tokens (Figma variables on 4:22884):
 *
 * - Field fill: surface.default; Disabled → surface.soft.
 * - Border: `input/border` (= border.subtle, no separate semantic role yet) 1 px;
 *   Focused → feedback.focus 2 px; Error → status.error 1 px.
 * - Error + focused (no Figma variant): keeps status.error and takes the 2 px focus width,
 *   so neither the error nor the focus cue is lost.
 * - Label and value: text.primary in every state (including Disabled, as drawn).
 * - Helper: text.secondary; Error → status.error; Success → status.success.
 * - Read-only and Loading are visually identical to Default in Figma.
 * - Placeholder: text.secondary (Figma shows no placeholder; pending design confirmation).
 */
export function resolveInputAppearance(input: InputAppearanceInput, theme: Theme): InputAppearance {
  const c = theme.colors;
  const focused = input.focused && !input.disabled;
  const isError = input.status === 'error';

  let fieldKey: InputFieldKey;
  if (input.disabled) fieldKey = 'disabled';
  else if (isError) fieldKey = focused ? 'errorFocused' : 'error';
  else fieldKey = focused ? 'focused' : 'default';

  const helperKey: InputHelperKey =
    input.status === 'error' ? 'error' : input.status === 'success' ? 'success' : 'neutral';

  const border =
    fieldKey === 'error' || fieldKey === 'errorFocused'
      ? c.status.error
      : fieldKey === 'focused'
        ? c.feedback.focus
        : c.border.subtle;

  return {
    fieldKey,
    helperKey,
    label: c.text.primary,
    value: c.text.primary,
    placeholder: c.text.secondary,
    fieldBackground: input.disabled ? c.surface.soft : c.surface.default,
    border,
    borderWidth: focused ? theme.borderWidth.focus : theme.borderWidth.hairline,
    helper: helperKey === 'error' ? c.status.error : helperKey === 'success' ? c.status.success : c.text.secondary,
    editable: !input.disabled && !input.readOnly,
  };
}

/**
 * Pure style factory. Every value comes from `theme`, except INPUT_FIELD_RADIUS.
 * The focused 2 px border reduces padding by 1 px so the value never shifts.
 */
export function createInputStyles(theme: Theme) {
  const padding = theme.spacing[12];
  const fieldFor = (key: InputFieldKey) => {
    const appearance = resolveInputAppearance(
      {
        status: key === 'error' || key === 'errorFocused' ? 'error' : 'default',
        disabled: key === 'disabled',
        readOnly: false,
        loading: false,
        focused: key === 'focused' || key === 'errorFocused',
      },
      theme,
    );
    return {
      backgroundColor: appearance.fieldBackground,
      borderColor: appearance.border,
      borderWidth: appearance.borderWidth,
      padding: padding - (appearance.borderWidth - theme.borderWidth.hairline),
    };
  };
  const helperColor = (key: InputHelperKey) =>
    resolveInputAppearance(
      { status: key === 'neutral' ? 'default' : key, disabled: false, readOnly: false, loading: false, focused: false },
      theme,
    ).helper;

  const base = StyleSheet.create({
    // Figma: vertical stack, gap 8.
    container: {
      alignSelf: 'stretch',
      gap: theme.spacing[8],
    },
    // Figma "MF / Label Small".
    label: {
      ...theme.typography.labelSmall,
      color: theme.colors.text.primary,
    },
    // Figma "Field": min-height 48, padding 12, radius 12; value "MF / Body Small".
    // lineHeight is omitted on the TextInput: iOS mis-positions single-line text with it.
    field: {
      minHeight: theme.sizes.touchTarget,
      borderRadius: INPUT_FIELD_RADIUS,
      fontFamily: theme.typography.bodySmall.fontFamily,
      fontSize: theme.typography.bodySmall.fontSize,
      letterSpacing: theme.typography.bodySmall.letterSpacing,
      color: theme.colors.text.primary,
      textAlignVertical: 'center',
      // The border is the focus indicator; suppress the browser's default outline (web).
      outlineWidth: 0,
    },
    // Figma "MF / Caption".
    helper: {
      ...theme.typography.caption,
    },
  });

  const fields = StyleSheet.create({
    default: fieldFor('default'),
    focused: fieldFor('focused'),
    error: fieldFor('error'),
    errorFocused: fieldFor('errorFocused'),
    disabled: fieldFor('disabled'),
  });

  const helpers = StyleSheet.create({
    neutral: { color: helperColor('neutral') },
    error: { color: helperColor('error') },
    success: { color: helperColor('success') },
  });

  return { ...base, fields, helpers };
}

export type InputStyles = ReturnType<typeof createInputStyles>;

const cache = new WeakMap<Theme, InputStyles>();

/** Memoised per theme object so every Input shares one StyleSheet. */
export function getInputStyles(theme: Theme): InputStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createInputStyles(theme);
  cache.set(theme, styles);
  return styles;
}
