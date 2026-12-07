import type { BadgeStatus } from '../../atoms/Badge';
import type { ButtonKind } from '../../atoms/Button';

export interface GoalCardAction {
  readonly label: string;
  readonly onPress: () => void;
  readonly kind?: ButtonKind;
  readonly accessibilityHint?: string;
  readonly disabled?: boolean;
  readonly testID?: string;
}

export interface GoalCardProps {
  /** Figma "Eyebrow" — e.g. "Cel aktywny". */
  readonly eyebrow?: string;
  /** Figma "Title" — goal name. */
  readonly title: string;
  /** Figma "Description" — e.g. "Język angielski • 72%". */
  readonly description?: string;
  /** Text status (never colour only). */
  readonly statusLabel?: string;
  readonly statusTone?: BadgeStatus;
  /** Makes the text block one button (open / edit). */
  readonly onPress?: () => void;
  readonly pressHint?: string;
  readonly primaryAction?: GoalCardAction;
  readonly secondaryActions?: readonly GoalCardAction[];
  readonly testID?: string;
}

export interface GoalCardColors {
  readonly background: string;
  readonly border: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly description: string;
  readonly shadow: string;
}
