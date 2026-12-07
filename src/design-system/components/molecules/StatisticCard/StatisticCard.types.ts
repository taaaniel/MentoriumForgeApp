/**
 * Layouts drawn in Figma:
 * - `card` — component "StatisticCard" (node 4:22988), also used by the dark
 *   dashboard metric row (4:23909): eyebrow label · H3 value · caption.
 * - `tile` — light dashboard metric tiles "Statistics & streak" (13:1818):
 *   centred pictogram · caption-style label · H3 value. Figma calls this the
 *   "Compact" story on handoff 4:25293.
 */
export type StatisticCardVariant = 'card' | 'tile';

/**
 * Pictograms used by the dashboard tiles (13:1819 / 13:1826 / 13:1832).
 * `streak` = Icon / fire 13:701, `learning` = Icon / City / progress 38:3274,
 * `progress` = Icon / City / castle 38:3256.
 */
export type StatisticCardIcon = 'streak' | 'learning' | 'progress';

export interface StatisticCardProps {
  /** Metric name, read first by assistive technology (handoff 4:25293). E.g. "Seria". */
  readonly label: string;
  /**
   * Value with its unit, e.g. "12 dni", "35 min", "77%". Omit when there is no
   * data yet (Figma story "Empty"): an em dash is shown and the accessible
   * name uses `emptyValueLabel`.
   */
  readonly value?: string;
  /** Context line under the value (card only), e.g. "Z rzędu", "Rekord: 16 dni". */
  readonly caption?: string;
  /** @default 'card' */
  readonly variant?: StatisticCardVariant;
  /** Tile pictogram. Ignored by the `card` variant (no pictogram in Figma 4:22988). */
  readonly icon?: StatisticCardIcon;
  /** Spoken in place of the em dash when `value` is missing. @default 'brak danych' */
  readonly emptyValueLabel?: string;
  /** Overrides the combined "label, value, caption" accessible name. */
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}
