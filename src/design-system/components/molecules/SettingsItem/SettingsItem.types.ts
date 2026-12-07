import type { ContentRowBaseProps } from '../ListItem/ListItem.types';

/**
 * Mentorium Forge SettingsItem — Figma component "SettingsItem" (4:23016), handoff 4:25419.
 * Category (eyebrow) + setting label (title) + current value (description).
 * Same anatomy and tokens as ListItem (4:23032).
 */
export type SettingsItemProps = ContentRowBaseProps & {
  /**
   * Figma story "ReadOnly": the value is shown but cannot be changed. The row
   * is not pressable and has no chevron, even when `onPress` / `showChevron` are set.
   * Visual equals Default (no Figma variant).
   */
  readonly readOnly?: boolean;
};
