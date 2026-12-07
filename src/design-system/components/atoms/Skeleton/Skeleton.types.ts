export interface SkeletonProps {
  /** Visible label and default accessible name. @default 'Ładowanie' */
  readonly label?: string;
  /**
   * Gentle opacity pulse. Never runs when the OS "reduce motion" setting is on
   * (or while it is still unknown). Stories pass `false` for deterministic frames.
   * @default true
   */
  readonly animated?: boolean;
  /**
   * Hide this placeholder from assistive technology, e.g. when the surrounding
   * region already announces that it is loading (Figma handoff 4:25221).
   * @default false
   */
  readonly hideFromAccessibility?: boolean;
  /** Overrides the accessible name; defaults to `label`. */
  readonly accessibilityLabel?: string;
  /** Stretch to the container width to reserve the final geometry. */
  readonly fullWidth?: boolean;
  readonly testID?: string;
}
