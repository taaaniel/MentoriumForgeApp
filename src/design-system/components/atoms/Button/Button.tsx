import { useId, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type BlurEvent,
  type FocusEvent,
  type GestureResponderEvent,
  type MouseEvent,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Icon } from '../../../icons';
import { useTheme } from '../../../themes/ThemeProvider';
import type { GradientToken } from '../../../themes/types';
import { getButtonStyles, isGradientToken, resolveButtonAppearance } from './Button.styles';
import type { ButtonInteraction, ButtonProps } from './Button.types';

/** Default accessibility hint for offline buttons (overridable via `accessibilityHint`). */
export const BUTTON_OFFLINE_HINT = 'Brak połączenia';

/** DOM/SVG-safe id fragment from React's useId (which contains `:` or `«»`). */
const toDomId = (reactId: string) => reactId.replace(/[^a-zA-Z0-9_-]/g, '');

/**
 * Keyboard-only focus ring. On web, mouse/touch focus must not show the ring
 * (`:focus-visible` semantics). Native focus only comes from keyboards, TV
 * remotes and switch access, so any focus counts.
 */
function isFocusVisible(): boolean {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return true;
  const active = document.activeElement;
  if (!active) return true;
  try {
    return active.matches(':focus-visible');
  } catch {
    // Engines without :focus-visible: fall back to always showing the ring.
    return true;
  }
}

function GradientFill({ gradient }: { readonly gradient: GradientToken }) {
  // SVG ids must be unique per document and must not contain React's useId delimiters.
  const id = `mf-button-gradient-${toDomId(useId())}`;
  return (
    <Svg width="100%" height="100%" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {gradient.stops.map((stop) => (
            <Stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

/**
 * Mentorium Forge Button — Figma component set "Button" (node 4:22845),
 * handoff spec node 4:25059.
 */
export function Button({
  label,
  onPress,
  onClick,
  kind = 'primary',
  size = 'medium',
  showArrow: showArrowProp,
  disabled = false,
  loading = false,
  offline = false,
  status = 'default',
  previewState,
  fullWidth = false,
  accessibilityLabel,
  accessibilityHint,
  testID,
  onHoverIn,
  onHoverOut,
  onPressIn,
  onPressOut,
  onFocus,
  onBlur,
  ...pressableProps
}: ButtonProps) {
  // Arrow signals "advance"; by default only the primary call to action shows it (SCR-QA cross-cutting).
  const showArrow = showArrowProp ?? kind === 'primary';
  const theme = useTheme();
  const styles = getButtonStyles(theme);

  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [focusVisible, setFocusVisible] = useState(false);
  const descriptionId = `mf-button-hint-${toDomId(useId())}`;

  const unavailable = disabled || offline;
  const blocked = unavailable || loading;

  const liveInteraction: ButtonInteraction = pressed ? 'pressed' : hovered ? 'hover' : 'none';
  const interaction: ButtonInteraction = previewState ?? liveInteraction;

  const appearance = resolveButtonAppearance(
    { kind, status, disabled, offline, loading, interaction, focusVisible: previewState ? false : focusVisible },
    theme,
  );
  const kindStyles = styles.kinds[appearance.key];
  const { background } = appearance.tokens;
  const contentColor = appearance.tokens.label;
  const isLarge = size === 'large';

  const handlePress = (event: GestureResponderEvent) => {
    if (blocked) return;
    onPress?.(event);
  };
  const handleClick = (event: unknown) => {
    if (blocked) return;
    onClick?.(event);
  };
  const handleHoverIn = (event: MouseEvent) => {
    setHovered(true);
    onHoverIn?.(event);
  };
  const handleHoverOut = (event: MouseEvent) => {
    setHovered(false);
    onHoverOut?.(event);
  };
  const handlePressIn = (event: GestureResponderEvent) => {
    if (!blocked) setPressed(true);
    onPressIn?.(event);
  };
  const handlePressOut = (event: GestureResponderEvent) => {
    setPressed(false);
    onPressOut?.(event);
  };
  const handleFocus = (event: FocusEvent) => {
    setFocusVisible(isFocusVisible());
    onFocus?.(event);
  };
  const handleBlur = (event: BlurEvent) => {
    setFocusVisible(false);
    onBlur?.(event);
  };

  const hint = accessibilityHint ?? (offline ? BUTTON_OFFLINE_HINT : undefined);
  // react-native-web drops accessibilityHint; expose it as an ARIA description instead.
  const webDescription = Platform.OS === 'web' && hint ? hint : undefined;

  return (
    <Pressable
      accessibilityRole="button"
      {...pressableProps}
      {...(onClick ? { onClick: handleClick } : null)}
      {...(webDescription ? { 'aria-describedby': descriptionId } : null)}
      testID={testID}
      // Loading stays focusable and announced as busy; disabled/offline are unavailable.
      disabled={unavailable}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: unavailable, busy: loading }}
      // ARIA props for react-native-web, which ignores accessibilityState.
      aria-busy={loading}
      aria-disabled={unavailable}
      onPress={handlePress}
      onHoverIn={handleHoverIn}
      onHoverOut={handleHoverOut}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onFocus={handleFocus}
      onBlur={handleBlur}
      style={[
        styles.container,
        isLarge && styles.containerLarge,
        fullWidth && styles.fullWidth,
        kindStyles.container,
        appearance.focusRing && styles.focusRing,
      ]}
    >
      {isGradientToken(background) ? (
        <View style={styles.layer}>
          <GradientFill gradient={background} />
        </View>
      ) : null}
      {appearance.tokens.innerShadow !== null ? (
        <View style={[styles.layer, kindStyles.highlight]} />
      ) : null}
      {webDescription ? (
        // Referenced by aria-describedby; hidden content is still used for the description.
        <Text nativeID={descriptionId} style={styles.hiddenDescription}>
          {webDescription}
        </Text>
      ) : null}
      <Text style={[styles.label, isLarge && styles.labelLarge, kindStyles.label]}>{label}</Text>
      {loading ? (
        <View
          style={styles.accessory}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          // Web: hide RN-web's nested role="progressbar"; the button exposes aria-busy (BTN-QA-09).
          aria-hidden
        >
          <ActivityIndicator
            style={styles.spinner}
            size="small"
            color={contentColor}
            testID={testID ? `${testID}-spinner` : undefined}
          />
        </View>
      ) : showArrow ? (
        <View style={styles.accessory}>
          <Icon
            name="arrow-right"
            color={appearance.tokens.icon}
            size={styles.iconSize}
            testID={testID ? `${testID}-arrow` : undefined}
          />
        </View>
      ) : null}
    </Pressable>
  );
}
