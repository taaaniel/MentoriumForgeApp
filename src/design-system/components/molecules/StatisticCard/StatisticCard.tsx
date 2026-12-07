import { Image, Platform, Text, View } from 'react-native';

import { useTheme } from '../../../themes/ThemeProvider';
import { getStatisticCardStyles, STATISTIC_ICONS } from './StatisticCard.styles';
import type { StatisticCardProps } from './StatisticCard.types';

/** Visible placeholder when a metric has no data yet (Figma story "Empty"). */
export const STATISTIC_EMPTY_VALUE = '—';
export const STATISTIC_EMPTY_VALUE_LABEL = 'brak danych';

/**
 * Accessible summary: metric name before value and unit, then context
 * (handoff 4:25293 "Read metric name before the value and unit").
 */
export function buildStatisticAccessibilityLabel(
  label: string,
  value: string | undefined,
  caption: string | undefined,
  emptyValueLabel: string = STATISTIC_EMPTY_VALUE_LABEL,
): string {
  return [label, value ?? emptyValueLabel, caption].filter((part) => part !== undefined && part !== '').join(', ');
}

/**
 * Mentorium Forge StatisticCard — Figma component "StatisticCard" (4:22988),
 * handoff 4:25293; tile layout from Dashboard "Statistics & streak" (13:1818).
 *
 * Not interactive. The card is a single accessibility element whose name
 * combines label, value and caption; inner texts are hidden from assistive
 * technology so the summary is not read twice.
 *
 * Platform notes: on web the container gets `role="group"` so the ARIA label
 * is exposed (a plain div ignores aria-label); native uses `accessible`.
 */
export function StatisticCard({
  label,
  value,
  caption,
  variant = 'card',
  icon,
  emptyValueLabel = STATISTIC_EMPTY_VALUE_LABEL,
  accessibilityLabel,
  testID,
}: StatisticCardProps) {
  const theme = useTheme();
  const styles = getStatisticCardStyles(theme);
  const isTile = variant === 'tile';
  const shownValue = value ?? STATISTIC_EMPTY_VALUE;
  const name = accessibilityLabel ?? buildStatisticAccessibilityLabel(label, value, caption, emptyValueLabel);
  const image = isTile && icon ? STATISTIC_ICONS[icon] : undefined;

  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={name}
      role={Platform.OS === 'web' ? 'group' : undefined}
      style={[styles.shell, isTile ? styles.tile : styles.card]}
    >
      {image ? (
        <Image
          source={image.source}
          style={{ width: image.size, height: image.size }}
          accessible={false}
          aria-hidden
          testID={testID ? `${testID}-icon` : undefined}
        />
      ) : null}
      <Text aria-hidden style={isTile ? styles.tileLabel : styles.eyebrow}>
        {label}
      </Text>
      <Text aria-hidden style={[styles.value, isTile && styles.tileValue]}>
        {shownValue}
      </Text>
      {!isTile && caption ? (
        <Text aria-hidden style={styles.caption}>
          {caption}
        </Text>
      ) : null}
    </View>
  );
}
