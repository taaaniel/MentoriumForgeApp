import type { SelectionControlGlyphs } from '../Checkbox/Checkbox.types';

/**
 * Switch shares the selection-control row styles and token resolver
 * (see Checkbox.styles.ts): Figma Switch 4:22921 uses the same variables and
 * metrics as Checkbox 4:22897. Only the indicator glyphs differ.
 *
 * Figma has NO track/thumb design for Switch (the set and the screens that
 * list settings, 4:23840 and 38:3919, contain none), so the glyph indicator is
 * implemented as drawn. A track/thumb visual is pending design approval.
 */
export {
  createSelectionControlStyles as createSwitchStyles,
  resolveSelectionControlAppearance as resolveSwitchAppearance,
} from '../Checkbox/Checkbox.styles';

/** Glyphs copied from Figma text layers 4:22913 (○) and 4:22916 (●). */
export const SWITCH_GLYPHS: SelectionControlGlyphs = { off: '○', on: '●' };
