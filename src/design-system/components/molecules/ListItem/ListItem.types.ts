import type { ReactNode } from 'react';
import type { BlurEvent, FocusEvent, GestureResponderEvent } from 'react-native';

/**
 * Shared props of the Figma "content row" family — ListItem (4:23032) and
 * SettingsItem (4:23016) have the same anatomy and tokens:
 * eyebrow (category) · title · description, on a card surface.
 */
export interface ContentRowBaseProps {
  /** Figma "Title" (MF / Title Medium). Wraps, never truncated. */
  readonly title: string;
  /** Figma "Eyebrow" — category (MF / Label Small, action.accent). */
  readonly eyebrow?: string;
  /** Figma "Description" — detail / current value (MF / Body Small, text.secondary). */
  readonly description?: string;
  /**
   * Makes the whole row one button (48 dp+). Ignored when `control` is set:
   * the control is then the only interactive element.
   */
  readonly onPress?: (event: GestureResponderEvent) => void;
  /**
   * Selected row (master–detail, current choice). No Figma variant yet:
   * PROVISIONAL visual (surface.soft, like the selection controls).
   */
  readonly selected?: boolean;
  /**
   * Row is the current destination/item in a navigation set (e.g. master–detail
   * rail). Web: `aria-current="true"`. Independent of `selected`, which on a
   * pressable row is exposed as `aria-pressed` on web (toggle-button semantics;
   * `aria-selected` is not valid on role button) and `accessibilityState.selected`
   * on native.
   */
  readonly current?: boolean;
  /** No Figma variant yet: PROVISIONAL visual (texts in text.secondary). */
  readonly disabled?: boolean;
  /**
   * Decorative leading icon (Settings screen 4:23840 uses 27 px glyphs in action.accent).
   * Hidden from assistive technology; the row carries the accessible name.
   */
  readonly leading?: ReactNode;
  /** Trailing chevron (Figma "Icon / chevron" 13:614) for navigation rows. */
  readonly showChevron?: boolean;
  /**
   * Trailing interactive control (e.g. Switch). Stays separately focusable
   * (handoff rule "make secondary actions separately focusable"); the row is
   * then not pressable. Give the control its own accessible name.
   */
  readonly control?: ReactNode;
  /** Overrides the accessible name; defaults to "title, description". */
  readonly accessibilityLabel?: string;
  readonly accessibilityHint?: string;
  readonly onFocus?: (event: FocusEvent) => void;
  readonly onBlur?: (event: BlurEvent) => void;
  /** Applied to the row; `-chevron` marks the chevron. */
  readonly testID?: string;
}

export type ListItemProps = ContentRowBaseProps;

/** Input to the pure appearance resolver shared by ListItem and SettingsItem. */
export interface ContentRowAppearanceInput {
  readonly selected: boolean;
  readonly disabled: boolean;
  readonly pressed: boolean;
  /** Keyboard focus is on the row (focus-visible on web, any focus on native). */
  readonly focusVisible: boolean;
}
