import { useState } from 'react';
import { Platform, Pressable, Text, type BlurEvent, type FocusEvent, type KeyDownEvent } from 'react-native';

import { useTheme } from '../../../themes/ThemeProvider';
import { CHECKBOX_GLYPHS, getSelectionControlStyles, resolveSelectionControlAppearance } from './Checkbox.styles';
import type { CheckboxProps, SelectionControlBaseProps, SelectionControlGlyphs } from './Checkbox.types';

/**
 * Keyboard-only focus ring. On web, mouse/touch focus must not show the ring
 * (`:focus-visible` semantics). Native focus only comes from keyboards and
 * switch access, so any focus counts. Same rule as Button.
 */
function isFocusVisible(): boolean {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return true;
  const active = document.activeElement;
  if (!active) return true;
  try {
    return active.matches(':focus-visible');
  } catch {
    return true;
  }
}

export type SelectionControlProps = SelectionControlBaseProps & {
  readonly role: 'checkbox' | 'radio' | 'switch';
  /** Checked / selected / on. */
  readonly selected: boolean;
  readonly glyphs: SelectionControlGlyphs;
  /** Called on activation when enabled. */
  readonly onActivate: () => void;
};

/**
 * Internal row shared by Checkbox, RadioButton and Switch — the three Figma
 * component sets have the same anatomy (indicator glyph + label, 48 dp row).
 * Not exported from the design-system index.
 *
 * Platform notes:
 * - Native reads `accessibilityState`; react-native-web ignores it, so the
 *   equivalent `aria-checked` / `aria-disabled` are passed as well.
 * - The indicator is a decorative text glyph hidden from assistive technology;
 *   the row carries the accessible name.
 */
export function SelectionControl({
  role,
  selected,
  glyphs,
  onActivate,
  label,
  accessibilityLabel,
  disabled = false,
  fullWidth = false,
  testID,
  onFocus,
  onBlur,
  ...pressableProps
}: SelectionControlProps) {
  const theme = useTheme();
  const styles = getSelectionControlStyles(theme);
  const [focusVisible, setFocusVisible] = useState(false);

  const appearance = resolveSelectionControlAppearance({ selected, disabled, focusVisible }, theme);
  const stateStyles = styles.appearances[appearance.key];

  const handlePress = () => {
    if (disabled) return;
    onActivate();
  };
  // Web: RN-web only activates on Space for role=button, so checkbox/radio/switch
  // need their own Space handler (ARIA APG). preventDefault stops page scroll (DS-QA-04).
  const handleKeyDown = (event: KeyDownEvent) => {
    const key = event.nativeEvent.key;
    if (key !== ' ' && key !== 'Spacebar') return;
    event.preventDefault();
    if (event.nativeEvent.repeat) return;
    handlePress();
  };
  const handleFocus = (event: FocusEvent) => {
    setFocusVisible(isFocusVisible());
    onFocus?.(event);
  };
  const handleBlur = (event: BlurEvent) => {
    setFocusVisible(false);
    onBlur?.(event);
  };

  return (
    <Pressable
      {...pressableProps}
      testID={testID}
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{
        checked: selected,
        disabled,
        ...(role === 'radio' ? { selected } : null),
      }}
      // ARIA for react-native-web, which ignores accessibilityState.
      aria-checked={selected}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={handlePress}
      {...(Platform.OS === 'web' ? { onKeyDown: handleKeyDown } : null)}
      onFocus={handleFocus}
      onBlur={handleBlur}
      style={[
        styles.container,
        label === undefined && styles.indicatorOnly,
        fullWidth && styles.fullWidth,
        stateStyles.container,
        appearance.focusRing && styles.focusRing,
      ]}
    >
      <Text
        style={[styles.indicator, stateStyles.indicator]}
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden
        testID={testID ? `${testID}-indicator` : undefined}
      >
        {selected ? glyphs.on : glyphs.off}
      </Text>
      {label !== undefined ? <Text style={[styles.label, stateStyles.label]}>{label}</Text> : null}
    </Pressable>
  );
}

/**
 * Mentorium Forge Checkbox — Figma component set "Checkbox" (node 4:22897),
 * handoff 4:25095. Controlled multi-select control; the whole row toggles.
 */
export function Checkbox({ checked, onChange, ...rest }: CheckboxProps) {
  return (
    <SelectionControl
      {...rest}
      role="checkbox"
      selected={checked}
      glyphs={CHECKBOX_GLYPHS}
      onActivate={() => onChange?.(!checked)}
    />
  );
}
