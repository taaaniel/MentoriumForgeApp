import { View } from 'react-native';

import { useTheme } from '../../../themes/ThemeProvider';
import { getProgressBarStyles, resolveProgressBarAppearance } from './ProgressBar.styles';
import type { ProgressBarProps } from './ProgressBar.types';

/**
 * Determinate progress bar. Figma component set "ProgressBar" (4:22948), handoff 4:25167.
 * Track + proportional fill; fill turns status/success at 100 % (Complete 4:22945).
 *
 * Platform notes:
 * - iOS/Android: `accessibilityRole="progressbar"` + `accessibilityValue` (integers;
 *   Android requires integer range values).
 * - Web: react-native-web reads `aria-value*`, passed with identical values.
 * - Indeterminate state from the handoff is not implemented (no approved visual).
 */
export function ProgressBar({
  value,
  min = 0,
  max = 100,
  accessibilityLabel,
  accessibilityValueText,
  testID,
  ...viewProps
}: ProgressBarProps) {
  const theme = useTheme();
  const styles = getProgressBarStyles(theme);
  const appearance = resolveProgressBarAppearance({ value, min, max }, theme);

  const a11yMin = Math.round(min);
  const a11yMax = Math.round(max);
  const a11yNow = Math.round(appearance.now);
  // Fill width is computed at runtime, so it is the only inline style.
  const fillWidth = `${appearance.ratio * 100}%` as const;

  return (
    <View
      {...viewProps}
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: a11yMin, max: a11yMax, now: a11yNow, text: accessibilityValueText }}
      aria-valuemin={a11yMin}
      aria-valuemax={a11yMax}
      aria-valuenow={a11yNow}
      aria-valuetext={accessibilityValueText}
      style={styles.container}
    >
      <View style={styles.track}>
        <View
          testID={testID ? `${testID}-fill` : undefined}
          style={[
            styles.fill,
            appearance.key === 'complete' ? styles.fillComplete : styles.fillDefault,
            { width: fillWidth },
          ]}
        />
      </View>
    </View>
  );
}
