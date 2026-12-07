import type { SelectionControlBaseProps } from '../Checkbox/Checkbox.types';

export type RadioButtonProps = SelectionControlBaseProps & {
  /** Controlled state. Figma "State=Selected" (4:22903). */
  readonly selected: boolean;
  /**
   * Called with `true` when an unselected, enabled radio is activated.
   * Pressing an already selected radio does nothing (exclusive choice).
   */
  readonly onChange?: (selected: true) => void;
};
