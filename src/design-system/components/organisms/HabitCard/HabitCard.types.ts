import type { BadgeStatus } from '../../atoms/Badge';
import type { GoalCardAction } from '../GoalCard/GoalCard.types';

export type HabitCardAction = GoalCardAction;

export interface HabitCardProps {
  /** Figma "Eyebrow" — e.g. "Do zrobienia". */
  readonly eyebrow?: string;
  /** Figma "Title" — habit name. */
  readonly title: string;
  /** Figma "Description" — e.g. "Dzisiaj · 20 min". */
  readonly description?: string;
  /** Streak / state text (never colour only). */
  readonly statusLabel?: string;
  readonly statusTone?: BadgeStatus;
  readonly onPress?: () => void;
  readonly pressHint?: string;
  /** Active switch; the visible label is also the accessible name. */
  readonly activeToggle?: {
    readonly label: string;
    readonly value: boolean;
    readonly onChange: (value: boolean) => void;
  };
  readonly primaryAction?: HabitCardAction;
  readonly secondaryActions?: readonly HabitCardAction[];
  readonly testID?: string;
}
