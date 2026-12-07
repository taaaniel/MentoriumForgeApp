import { useEffect, useId, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Platform,
  Text,
  TextInput,
  View,
  type BlurEvent,
  type FocusEvent,
} from 'react-native';

import { useTheme } from '../../../themes/ThemeProvider';
import { getInputStyles, resolveInputAppearance } from './Input.styles';
import type { InputProps } from './Input.types';

/**
 * Mentorium Forge Input — Figma component set "Input" (4:22884), handoff 4:25077.
 * Persistent label + controlled TextInput + helper / error text.
 *
 * Platform notes:
 * - Accessible name = `label`. The helper text is the accessibility hint on
 *   native; on web (react-native-web drops hints) it is linked with
 *   `aria-describedby`, and the error state sets `aria-invalid`.
 * - Error announcement ("announce errors after validation"): Android uses a
 *   `polite` live region on the helper, web uses `aria-live`,
 *   iOS has no live regions, so the message is announced with
 *   `AccessibilityInfo.announceForAccessibility` when an error appears or
 *   changes after the first render.
 * - Read-only uses the TextInput `readOnly` prop: focusable/selectable, not editable.
 * - Loading has no visual indicator in Figma (4:22879 equals Default); it is
 *   exposed as `busy` only. A visual is pending design.
 */
export function Input({
  label,
  value,
  onChangeText,
  helperText,
  status = 'default',
  disabled = false,
  readOnly = false,
  loading = false,
  previewState,
  accessibilityLabel,
  accessibilityHint,
  testID,
  onFocus,
  onBlur,
  ...textInputProps
}: InputProps) {
  const theme = useTheme();
  const styles = getInputStyles(theme);
  const [focused, setFocused] = useState(false);
  const baseId = useId();
  const helperId = `${baseId}-helper`;

  const appearance = resolveInputAppearance(
    { status, disabled, readOnly, loading, focused: previewState === 'focused' || focused },
    theme,
  );
  const isError = status === 'error';
  const hasHelper = helperText !== undefined && helperText !== '';

  // iOS: announce validation errors (no live regions). Skip the initial render.
  const errorMessage = isError && hasHelper ? helperText : null;
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (Platform.OS === 'ios' && errorMessage) {
      AccessibilityInfo.announceForAccessibility(errorMessage);
    }
  }, [errorMessage]);

  const handleFocus = (event: FocusEvent) => {
    setFocused(true);
    onFocus?.(event);
  };
  const handleBlur = (event: BlurEvent) => {
    setFocused(false);
    onBlur?.(event);
  };

  const isWeb = Platform.OS === 'web';
  // ARIA for react-native-web, which ignores accessibilityState / accessibilityHint.
  const webAria = isWeb
    ? {
        'aria-invalid': isError,
        // Only when true: RN-web sets the DOM `readonly` attribute whenever aria-readonly
        // is non-null, even `false` (DS-QA-02).
        ...(readOnly ? { 'aria-readonly': true } : null),
        ...(hasHelper ? { 'aria-describedby': helperId } : null),
      }
    : null;
  const webLive = isWeb && isError ? { 'aria-live': 'polite' as const } : null;

  return (
    <View style={styles.container}>
      <Text style={styles.label} testID={testID ? `${testID}-label` : undefined}>
        {label}
      </Text>
      <TextInput
        {...textInputProps}
        {...webAria}
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        editable={!disabled}
        readOnly={!appearance.editable}
        placeholderTextColor={appearance.placeholder}
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityHint={accessibilityHint ?? (hasHelper ? helperText : undefined)}
        accessibilityState={{ disabled, busy: loading }}
        aria-busy={loading}
        aria-disabled={disabled}
        onFocus={handleFocus}
        onBlur={handleBlur}
        style={[styles.field, styles.fields[appearance.fieldKey]]}
      />
      {hasHelper ? (
        <Text
          {...webLive}
          nativeID={helperId}
          testID={testID ? `${testID}-helper` : undefined}
          accessibilityLiveRegion={isError ? 'polite' : 'none'}
          style={[styles.helper, styles.helpers[appearance.helperKey]]}
        >
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}
