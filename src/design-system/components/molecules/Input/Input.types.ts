import type { TextInputProps } from 'react-native';

/**
 * Validation status of the field. Figma "State=Error" (4:22859) and
 * "State=Success" (4:22874); everything else is `default`.
 */
export type InputStatus = 'default' | 'error' | 'success';

/** Forces the focused visual for Storybook / visual QA only. Never use in product screens. */
export type InputPreviewState = 'focused';

/**
 * Props Input does not take from TextInput: it owns the field styling,
 * editability and accessibility semantics.
 */
type OwnedTextInputProps =
  | 'style'
  | 'value'
  | 'onChangeText'
  | 'editable'
  | 'readOnly'
  | 'placeholderTextColor'
  | 'accessibilityLabel'
  | 'accessibilityHint'
  | 'accessibilityState'
  | 'aria-label'
  | 'aria-labelledby'
  | 'aria-busy'
  | 'aria-disabled'
  | 'testID';

/**
 * Mentorium Forge Input — Figma component set "Input" (4:22884), handoff 4:25077.
 * Anatomy: persistent label + editable value + helper or error text.
 */
export interface InputProps extends Omit<TextInputProps, OwnedTextInputProps> {
  /** Persistent visible label (Figma "Label"); also the default accessible name. Never replaced by the placeholder. */
  readonly label: string;
  /** Controlled value (Figma "Value"). */
  readonly value: string;
  readonly onChangeText?: (text: string) => void;
  /**
   * Helper, success or error message under the field. Its colour follows `status`.
   * Exposed as the accessibility hint (native) / aria-describedby (web).
   */
  readonly helperText?: string;
  /** @default 'default' */
  readonly status?: InputStatus;
  /** Figma "State=Disabled" (4:22864): not editable, not focusable. */
  readonly disabled?: boolean;
  /** Figma "State=Read-only" (4:22869): focusable and selectable, not editable. */
  readonly readOnly?: boolean;
  /** Figma "State=Loading" (4:22879): announced as busy; stays editable. */
  readonly loading?: boolean;
  /** Documentation/QA only: forces the Focused visual (4:22854). */
  readonly previewState?: InputPreviewState;
  /** Overrides the accessible name; defaults to `label`. */
  readonly accessibilityLabel?: string;
  /** Overrides the accessibility hint; defaults to `helperText`. */
  readonly accessibilityHint?: string;
  /** Applied to the TextInput; `-label` and `-helper` suffixes mark the texts. */
  readonly testID?: string;
}

/** Input to the pure appearance resolver. */
export interface InputAppearanceInput {
  readonly status: InputStatus;
  readonly disabled: boolean;
  readonly readOnly: boolean;
  readonly loading: boolean;
  /** The field has focus (or previewState = 'focused'). */
  readonly focused: boolean;
}
