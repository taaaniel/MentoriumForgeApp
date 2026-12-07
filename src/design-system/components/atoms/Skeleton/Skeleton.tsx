import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Text } from 'react-native';

import { useTheme } from '../../../themes/ThemeProvider';
import {
  getSkeletonStyles,
  resolveSkeletonAppearance,
  SKELETON_GLYPH,
  SKELETON_PULSE_DURATION,
} from './Skeleton.styles';
import type { SkeletonProps } from './Skeleton.types';

/** Default visible label and accessible name. */
export const SKELETON_DEFAULT_LABEL = 'Ładowanie';

/**
 * OS "reduce motion" preference. `null` while unknown — callers treat that as
 * "do not animate". Only subscribes when `enabled`, so static skeletons do no
 * async work.
 */
export function useReduceMotion(enabled: boolean): boolean | null {
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active) setReduceMotion(value);
      })
      .catch(() => {
        if (active) setReduceMotion(true);
      });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      if (active) setReduceMotion(value);
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, [enabled]);
  return reduceMotion;
}

/**
 * Mentorium Forge Skeleton — Figma "Skeleton" (node 4:22969), handoff 4:25221.
 * Non-interactive loading placeholder: dash + label on surface.soft.
 *
 * Accessibility: announced once as a busy progressbar named by `label`; the
 * visual parts are hidden. `hideFromAccessibility` hides it entirely when the
 * parent region announces loading.
 *
 * Motion: opacity pulse via RN Animated (native driver off on web), disabled
 * when reduce motion is on or unknown, and when `animated={false}`.
 */
export function Skeleton({
  label = SKELETON_DEFAULT_LABEL,
  animated = true,
  hideFromAccessibility = false,
  accessibilityLabel,
  fullWidth = false,
  testID,
}: SkeletonProps) {
  const theme = useTheme();
  const styles = getSkeletonStyles(theme);
  const { pulseMinOpacity } = resolveSkeletonAppearance(theme);
  const reduceMotion = useReduceMotion(animated);
  const shouldAnimate = animated && reduceMotion === false;
  // Stable per instance; lazily created once (refs may not be read during render).
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!shouldAnimate) {
      opacity.setValue(1);
      return undefined;
    }
    const useNativeDriver = Platform.OS !== 'web';
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: pulseMinOpacity, duration: SKELETON_PULSE_DURATION, useNativeDriver }),
        Animated.timing(opacity, { toValue: 1, duration: SKELETON_PULSE_DURATION, useNativeDriver }),
      ]),
    );
    pulse.start();
    return () => {
      pulse.stop();
      opacity.setValue(1);
    };
  }, [shouldAnimate, opacity, pulseMinOpacity]);

  const a11y = hideFromAccessibility
    ? ({
        accessible: false,
        accessibilityElementsHidden: true,
        importantForAccessibility: 'no-hide-descendants',
        'aria-hidden': true,
      } as const)
    : ({
        accessible: true,
        accessibilityRole: 'progressbar',
        accessibilityLabel: accessibilityLabel ?? label,
        accessibilityState: { busy: true },
        // ARIA for react-native-web, which ignores accessibilityState.
        'aria-busy': true,
      } as const);

  return (
    <Animated.View
      {...a11y}
      testID={testID}
      style={[styles.container, fullWidth && styles.fullWidth, { opacity }]}
    >
      <Text style={styles.indicator} testID={testID ? `${testID}-indicator` : undefined}>
        {SKELETON_GLYPH}
      </Text>
      <Text style={styles.label}>{label}</Text>
    </Animated.View>
  );
}
