import type { SelectionControlGlyphs } from '../Checkbox/Checkbox.types';

/**
 * RadioButton shares the selection-control row styles and token resolver
 * (see Checkbox.styles.ts): Figma RadioButton 4:22909 uses the same variables
 * and metrics as Checkbox 4:22897. Only the indicator glyphs differ.
 */
export {
  createSelectionControlStyles as createRadioButtonStyles,
  resolveSelectionControlAppearance as resolveRadioButtonAppearance,
} from '../Checkbox/Checkbox.styles';

/** Glyphs copied from Figma text layers 4:22901 (○) and 4:22904 (◉). */
export const RADIO_BUTTON_GLYPHS: SelectionControlGlyphs = { off: '○', on: '◉' };
