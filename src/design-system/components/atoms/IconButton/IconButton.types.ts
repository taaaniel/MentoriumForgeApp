import type { PressableProps } from 'react-native';

import type { AtomsAGlyphName } from '../../../icons/glyphs/atomsA';

/** Glyphs available to IconButton (Figma "Circular controls" 13:760). */
export type IconButtonIcon = AtomsAGlyphName;

/**
 * - `default`: Figma component set "IconButton" (4:22957) — rounded square, surface fill, accent glyph.
 * - `primary`: brass gradient circle (IconButton / plus 13:761, mic 13:765).
 * - `outline`: surface circle with a toned border (x 13:769, repeat 13:773, check 13:777, star 13:781).
 */
export type IconButtonKind = 'default' | 'primary' | 'outline';

/** Border + glyph colour of `outline` buttons: accent (repeat, star), error (x), success (check). */
export type IconButtonTone = 'accent' | 'error' | 'success';

/** `medium` = 48 dp (all controls); `large` = 68 dp (IconButton / mic 13:765). */
export type IconButtonSize = 'medium' | 'large';

/** Visual interaction state; Figma only defines Default, Focused and Disabled. */
export type IconButtonInteraction = 'none' | 'focused';

/** Forces the focused visual for Storybook / visual QA only. Never use in product screens. */
export type IconButtonPreviewState = 'focused';

type OwnedPressableProps =
  | 'children'
  | 'style'
  | 'disabled'
  | 'onPress'
  | 'accessibilityLabel'
  | 'accessibilityState'
  | 'accessibilityRole'
  | 'aria-label'
  | 'aria-disabled'
  | 'testID';

export interface IconButtonProps extends Omit<PressableProps, OwnedPressableProps> {
  readonly icon: IconButtonIcon;
  /** Required accessible name (Figma handoff 4:25185: "Require an accessible name"). */
  readonly accessibilityLabel: string;
  readonly onPress?: PressableProps['onPress'];
  /** @default 'default' */
  readonly kind?: IconButtonKind;
  /** Only used by `kind="outline"`. @default 'accent' */
  readonly tone?: IconButtonTone;
  /** @default 'medium' */
  readonly size?: IconButtonSize;
  readonly disabled?: boolean;
  /**
   * Web tooltip text (browser-native `title`), defaults to `accessibilityLabel`.
   * Pass `null` to suppress. Ignored on iOS/Android.
   */
  readonly tooltip?: string | null;
  /** Documentation/QA only: forces the focused visual. */
  readonly previewState?: IconButtonPreviewState;
  readonly testID?: string;
}

export interface IconButtonAppearanceInput {
  readonly kind: IconButtonKind;
  readonly tone: IconButtonTone;
  readonly disabled: boolean;
  readonly interaction: IconButtonInteraction;
  /** Keyboard focus is on the button (focus-visible on web, any focus on native). */
  readonly focusVisible: boolean;
}
