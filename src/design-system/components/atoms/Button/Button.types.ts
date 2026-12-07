import type { PressableProps } from 'react-native';

/**
 * Button kinds from the Figma component set "Button" (node 4:22845).
 * Success is a *status* (it confirms a completed action), not a kind.
 */
export type ButtonKind = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';

/**
 * Figma defines Small, Medium and Large. Small is visually identical to Medium
 * in the approved design (127x48) because of the 48 px minimum touch target.
 */
export type ButtonSize = 'small' | 'medium' | 'large';

export type ButtonStatus = 'default' | 'success';

/** Visual interaction state; `none` is the resting state. */
export type ButtonInteraction = 'none' | 'hover' | 'pressed' | 'focused';

/** Forces an interaction state for Storybook / visual QA only. Never use in product screens. */
export type ButtonPreviewState = Exclude<ButtonInteraction, 'none'>;

/**
 * Props Button does not take from Pressable: it owns its styling, children,
 * press gating and accessibility semantics.
 */
type OwnedPressableProps =
  | 'children'
  | 'style'
  | 'disabled'
  | 'onPress'
  | 'accessibilityLabel'
  | 'accessibilityHint'
  | 'accessibilityState'
  | 'accessibilityRole'
  | 'aria-label'
  | 'aria-busy'
  | 'aria-disabled'
  | 'testID';

/**
 * Remaining Pressable props are forwarded, so wrappers such as expo-router's
 * `<Link asChild>` can inject `onPressIn`, `role`, `onFocus` etc.
 */
export interface ButtonProps extends Omit<PressableProps, OwnedPressableProps> {
  /** Visible label and default accessible name. Use a verb (Figma handoff rule). */
  readonly label: string;
  readonly onPress?: PressableProps['onPress'];
  /**
   * Web-only click handler injected by expo-router `<Link asChild>`.
   * Gated by disabled/loading/offline the same way as `onPress`.
   */
  readonly onClick?: (event: unknown) => void;
  /** @default 'primary' */
  readonly kind?: ButtonKind;
  /** @default 'medium' */
  readonly size?: ButtonSize;
  /** Trailing decorative arrow ("advance"). @default true for kind 'primary', false otherwise */
  readonly showArrow?: boolean;
  readonly disabled?: boolean;
  /** Busy: shows a spinner, keeps the label, blocks duplicate submission. */
  readonly loading?: boolean;
  /** Action unavailable without network. Rendered like disabled, with an explanatory hint. */
  readonly offline?: boolean;
  /** @default 'default' */
  readonly status?: ButtonStatus;
  /** Documentation/QA only: forces hover, pressed or focused visuals. */
  readonly previewState?: ButtonPreviewState;
  /** Stretch to the container width. */
  readonly fullWidth?: boolean;
  /** Overrides the accessible name; defaults to `label`. Stays stable while loading. */
  readonly accessibilityLabel?: string;
  /** Defaults to an offline explanation when `offline` is set. */
  readonly accessibilityHint?: string;
  readonly testID?: string;
}

/** Input to the pure appearance resolver. */
export interface ButtonAppearanceInput {
  readonly kind: ButtonKind;
  readonly status: ButtonStatus;
  readonly disabled: boolean;
  readonly offline: boolean;
  readonly loading: boolean;
  readonly interaction: ButtonInteraction;
  /** Keyboard focus is on the button (focus-visible on web, any focus on native). */
  readonly focusVisible: boolean;
}
