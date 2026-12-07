import type { SelectionControlBaseProps } from '../Checkbox/Checkbox.types';

export type SwitchProps = SelectionControlBaseProps & {
  /** Controlled state. Figma "State=On" (4:22915). */
  readonly value: boolean;
  /** Called with the next value immediately on activation; not called while disabled. */
  readonly onChange?: (value: boolean) => void;
};
