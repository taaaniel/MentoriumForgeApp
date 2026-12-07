import type { ViewProps } from 'react-native';

type OwnedViewProps =
  | 'children'
  | 'style'
  | 'accessible'
  | 'accessibilityLabel'
  | 'accessibilityRole'
  | 'accessibilityValue'
  | 'aria-label'
  | 'aria-valuemin'
  | 'aria-valuemax'
  | 'aria-valuenow'
  | 'aria-valuetext'
  | 'testID';

/**
 * Determinate progress. Figma component set "ProgressBar" (4:22948): State Default / Complete.
 * "Complete" is derived (value >= max), not a separate prop.
 * Indeterminate progress is listed in the handoff (4:25167) but has no approved visual — not implemented.
 */
export interface ProgressBarProps extends Omit<ViewProps, OwnedViewProps> {
  /** Current value; clamped to [min, max]. */
  readonly value: number;
  /** @default 0 */
  readonly min?: number;
  /** @default 100 */
  readonly max?: number;
  /** Required accessible name (handoff 4:25167: "Expose named value and bounds"). */
  readonly accessibilityLabel: string;
  /** Optional spoken value, e.g. "3 z 5 lekcji". */
  readonly accessibilityValueText?: string;
  readonly testID?: string;
}

export interface ProgressBarAppearanceInput {
  readonly value: number;
  readonly min: number;
  readonly max: number;
}
