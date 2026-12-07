import { useState } from 'react';
import { Platform, Pressable, Text, View, type BlurEvent, type FocusEvent } from 'react-native';

import { useTheme } from '../../../themes/ThemeProvider';
import { getChipStyles, resolveChipAppearance } from './Chip.styles';
import type { ChipProps } from './Chip.types';

/** Figma selection marker (text "✓" in 4:22964). */
export const CHIP_SELECTED_MARKER = '✓';
/** Figma keeps the marker slot in the Default variant as a zero-width space (4:22961). */
const CHIP_EMPTY_MARKER = '​';

/** Keyboard-only focus on web (`:focus-visible`); any focus on native. Same rule as Button. */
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

/**
 * Selectable filter chip. Figma component set "Chip" (4:22966), handoff 4:25203.
 * The visual chip keeps the Figma height (38 dp); an invisible wrapper expands
 * the hit area to the 48 dp minimum target.
 *
 * Platform notes:
 * - iOS/Android: toggle semantics via `accessibilityRole="button"` + `accessibilityState.selected`.
 * - Web: react-native-web ignores accessibilityState, so `aria-pressed` carries the
 *   selected state (correct toggle-button semantics; `aria-selected` is invalid on buttons).
 */
export function Chip({
  label,
  selected = false,
  onPress,
  accessibilityLabel,
  previewState,
  testID,
  onFocus,
  onBlur,
  ...pressableProps
}: ChipProps) {
  const theme = useTheme();
  const styles = getChipStyles(theme);
  const [focusVisible, setFocusVisible] = useState(false);

  const appearance = resolveChipAppearance(
    { selected, focused: previewState === 'focused' || focusVisible },
    theme,
  );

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
      accessibilityRole="button"
      {...pressableProps}
      {...(Platform.OS === 'web' ? { 'aria-pressed': selected } : null)}
      testID={testID}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected, disabled: pressableProps.disabled ?? false }}
      onPress={onPress}
      onFocus={handleFocus}
      onBlur={handleBlur}
      style={styles.target}
    >
      <View
        testID={testID ? `${testID}-chip` : undefined}
        style={[
          styles.chip,
          selected ? styles.chipSelected : styles.chipDefault,
          appearance.focusRing && styles.focusRing,
        ]}
      >
        <Text
          style={styles.marker}
          accessibilityElementsHidden
          importantForAccessibility="no"
          aria-hidden
          testID={testID ? `${testID}-marker` : undefined}
        >
          {selected ? CHIP_SELECTED_MARKER : CHIP_EMPTY_MARKER}
        </Text>
        <Text style={styles.label}>{label}</Text>
      </View>
    </Pressable>
  );
}
