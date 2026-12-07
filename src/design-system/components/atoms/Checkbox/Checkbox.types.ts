import type { PressableProps } from 'react-native';

/**
 * Props the selection controls (Checkbox, RadioButton, Switch) own instead of
 * taking them from Pressable: styling, children, press gating and semantics.
 */
type OwnedPressableProps =
  | 'children'
  | 'style'
  | 'disabled'
  | 'onPress'
  | 'role'
  | 'accessibilityLabel'
  | 'accessibilityRole'
  | 'accessibilityState'
  | 'aria-label'
  | 'aria-checked'
  | 'aria-disabled'
  | 'aria-selected'
  | 'testID';

/** Either a visible label or an explicit accessible name is required. */
type SelectionControlName =
  | {
      /** Visible label; also the default accessible name. Wraps, never truncated. */
      readonly label: string;
      readonly accessibilityLabel?: string;
    }
  | {
      readonly label?: undefined;
      /** Required when there is no visible label. */
      readonly accessibilityLabel: string;
    };

/**
 * Shared props of the Figma selection-control family
 * (Checkbox 4:22897, RadioButton 4:22909, Switch 4:22921): one row with an
 * indicator glyph and a label; the whole row is the 48 dp target.
 */
export type SelectionControlBaseProps = Omit<PressableProps, OwnedPressableProps> &
  SelectionControlName & {
    readonly disabled?: boolean;
    /** Stretch the row to the container width (settings lists, forms). */
    readonly fullWidth?: boolean;
    readonly testID?: string;
  };

export type CheckboxProps = SelectionControlBaseProps & {
  /** Controlled state. Figma "State=Selected" (4:22891). */
  readonly checked: boolean;
  /** Called with the next value; not called while disabled. */
  readonly onChange?: (checked: boolean) => void;
};

/** Input to the pure appearance resolver shared by the selection controls. */
export interface SelectionControlAppearanceInput {
  /** Checked / selected / on. */
  readonly selected: boolean;
  readonly disabled: boolean;
  /** Keyboard focus is on the control (focus-visible on web, any focus on native). */
  readonly focusVisible: boolean;
}

/** Indicator glyphs copied verbatim from the Figma text layers. */
export interface SelectionControlGlyphs {
  readonly on: string;
  readonly off: string;
}
