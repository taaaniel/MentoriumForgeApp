import type { ButtonKind } from '../../atoms/Button';

/**
 * Optional single next step (handoff 4:25437 "Keep one next step").
 * Rendered with the Button atom. Not drawn on the Figma component; placement
 * below the copy is pending design approval.
 */
export interface MessageAction {
  readonly label: string;
  readonly onPress: () => void;
  /** Defaults per component: EmptyState 'primary', ErrorMessage 'outline'. */
  readonly kind?: ButtonKind;
  readonly accessibilityHint?: string;
  readonly disabled?: boolean;
  readonly loading?: boolean;
}

/** Figma properties shared by EmptyState 4:23020 and ErrorMessage 4:23024. */
export interface MessageCardContent {
  /** Context label (MF / Label Small, action.accent), e.g. "Stan początkowy". */
  readonly eyebrow?: string;
  /** Headline (MF / Title Medium). */
  readonly title: string;
  /** Explanation / recovery instruction (MF / Body Small, text.secondary). */
  readonly description?: string;
  readonly action?: MessageAction;
  /**
   * Heading level of the title on web (RN-web renders `<h{level}>`). Defaults
   * to 3: the card sits inside a screen that owns h1/h2. Native exposes a
   * header role without levels.
   */
  readonly headingLevel?: MessageHeadingLevel;
  readonly testID?: string;
}

export type MessageHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export type EmptyStateProps = MessageCardContent;
