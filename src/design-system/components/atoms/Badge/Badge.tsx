import { Platform, Text, View } from 'react-native';

import { useTheme } from '../../../themes/ThemeProvider';
import { getBadgeStyles } from './Badge.styles';
import type { BadgeProps } from './Badge.types';

/** Figma status marker glyph (text "•" in node 4:22925 et al.). */
const BADGE_MARKER = '•';

/**
 * Passive status label. Figma component set "Badge" (4:22939), handoff 4:25149.
 * Not interactive. The status is always carried by the visible label; the
 * coloured marker is decorative and hidden from assistive tech.
 * Platform notes:
 * - iOS/Android: one accessible element named by `accessibilityLabel ?? label`.
 * - Web: react-native-web drops role "text", so an `aria-label` would sit on a
 *   generic div and be ignored. The visible label is read instead; a custom
 *   `accessibilityLabel` is rendered as screen-reader-only text and the visible
 *   label is hidden from assistive tech (DS-QA-08).
 */
export function Badge({ label, status = 'info', accessibilityLabel, testID, ...viewProps }: BadgeProps) {
  const theme = useTheme();
  const styles = getBadgeStyles(theme);
  const isWeb = Platform.OS === 'web';
  const customName = accessibilityLabel !== undefined && accessibilityLabel !== label ? accessibilityLabel : undefined;
  const hideVisibleLabel = isWeb && customName !== undefined;
  return (
    <View
      {...viewProps}
      testID={testID}
      {...(isWeb
        ? null
        : { accessible: true, accessibilityRole: 'text' as const, accessibilityLabel: accessibilityLabel ?? label })}
      style={styles.container}
    >
      <Text
        style={[styles.marker, styles.markers[status]]}
        accessibilityElementsHidden
        importantForAccessibility="no"
        aria-hidden
        testID={testID ? `${testID}-marker` : undefined}
      >
        {BADGE_MARKER}
      </Text>
      <Text style={styles.label} {...(hideVisibleLabel ? { 'aria-hidden': true } : null)}>
        {label}
      </Text>
      {hideVisibleLabel ? (
        <Text style={styles.visuallyHidden} testID={testID ? `${testID}-name` : undefined}>
          {customName}
        </Text>
      ) : null}
    </View>
  );
}
