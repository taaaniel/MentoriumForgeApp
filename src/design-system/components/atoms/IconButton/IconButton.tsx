import { useEffect, useId, useRef, useState, type ComponentRef } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type BlurEvent,
  type FocusEvent,
  type GestureResponderEvent,
} from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { atomsAGlyphs } from '../../../icons/glyphs/atomsA';
import { useTheme } from '../../../themes/ThemeProvider';
import type { GradientToken } from '../../../themes/types';
import {
  getIconButtonStyles,
  ICON_BUTTON_GLYPH_SIZE,
  isGradientToken,
  resolveIconButtonAppearance,
} from './IconButton.styles';
import type { IconButtonIcon, IconButtonInteraction, IconButtonProps } from './IconButton.types';

/** DOM/SVG-safe id fragment from React's useId. */
const toDomId = (reactId: string) => reactId.replace(/[^a-zA-Z0-9_-]/g, '');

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

interface AttributeTarget {
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
}

function isAttributeTarget(node: unknown): node is AttributeTarget {
  return (
    typeof node === 'object' &&
    node !== null &&
    typeof (node as Partial<AttributeTarget>).setAttribute === 'function' &&
    typeof (node as Partial<AttributeTarget>).removeAttribute === 'function'
  );
}

function GradientFill({ gradient }: { readonly gradient: GradientToken }) {
  const id = `mf-icon-button-gradient-${toDomId(useId())}`;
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

function Glyph({
  name,
  color,
  size,
  testID,
}: {
  readonly name: IconButtonIcon;
  readonly color: string;
  readonly size: number;
  readonly testID?: string;
}) {
  const glyph = atomsAGlyphs[name];
  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 0 ${glyph.viewBox} ${glyph.viewBox}`}
      fill="none"
      accessible={false}
      testID={testID}
    >
      {glyph.paths.map((d) => (
        <Path
          key={d}
          d={d}
          stroke={color}
          strokeWidth={glyph.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}

/**
 * Icon-only action. Figma component set "IconButton" (4:22957), reference
 * glyph controls 13:760, handoff 4:25185.
 *
 * Platform notes:
 * - Web: tooltip is the browser-native `title` attribute (set on the DOM node,
 *   since react-native-web does not forward `title`); defaults to the accessible name.
 * - iOS/Android: no tooltip; the accessible name is announced by the screen reader.
 */
export function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  kind = 'default',
  tone = 'accent',
  size = 'medium',
  disabled = false,
  tooltip,
  previewState,
  testID,
  onFocus,
  onBlur,
  ...pressableProps
}: IconButtonProps) {
  const theme = useTheme();
  const styles = getIconButtonStyles(theme);
  const [focusVisible, setFocusVisible] = useState(false);
  const ref = useRef<ComponentRef<typeof Pressable>>(null);

  const interaction: IconButtonInteraction = previewState ?? 'none';
  const appearance = resolveIconButtonAppearance(
    { kind, tone, disabled, interaction, focusVisible: previewState ? false : focusVisible },
    theme,
  );
  const appearanceStyles = styles.appearances[appearance.key];
  const { background } = appearance.tokens;

  const tooltipText = tooltip === null ? null : (tooltip ?? accessibilityLabel);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node: unknown = ref.current;
    if (!isAttributeTarget(node)) return;
    if (tooltipText) node.setAttribute('title', tooltipText);
    else node.removeAttribute('title');
  }, [tooltipText]);

  const handlePress = (event: GestureResponderEvent) => {
    if (disabled) return;
    onPress?.(event);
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
      accessibilityRole="button"
      {...pressableProps}
      ref={ref}
      testID={testID}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      // react-native-web ignores accessibilityState.
      aria-disabled={disabled}
      onPress={handlePress}
      onFocus={handleFocus}
      onBlur={handleBlur}
      style={[
        styles.container,
        kind === 'default' ? styles.square : styles.circle,
        size === 'large' && styles.large,
        appearanceStyles.container,
        appearance.focusBorder && styles.focusBorder,
        appearance.focusRing && styles.focusRing,
      ]}
    >
      {isGradientToken(background) ? (
        <View style={styles.layer}>
          <GradientFill gradient={background} />
        </View>
      ) : null}
      {appearance.tokens.innerShadow !== null ? <View style={[styles.layer, appearanceStyles.highlight]} /> : null}
      {/* Positioned wrapper: on web the absolute gradient/highlight layers would
          otherwise paint over the in-flow glyph (DS-QA-01). */}
      <View style={styles.glyph}>
        <Glyph
          name={icon}
          color={appearance.tokens.glyph}
          size={ICON_BUTTON_GLYPH_SIZE[size]}
          testID={testID ? `${testID}-glyph` : undefined}
        />
      </View>
    </Pressable>
  );
}
