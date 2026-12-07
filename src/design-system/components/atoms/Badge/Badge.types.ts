import type { ViewProps } from 'react-native';

/** Figma component set "Badge" (4:22939) states. */
export type BadgeStatus = 'info' | 'success' | 'warning' | 'error' | 'offline';

export interface BadgeProps extends Omit<ViewProps, 'children' | 'style' | 'accessibilityLabel' | 'accessibilityRole'> {
  /** Visible status label — required so status never relies on colour alone (handoff 4:25149). */
  readonly label: string;
  /** @default 'info' */
  readonly status?: BadgeStatus;
  /** Overrides the accessible name; defaults to `label`. */
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}
