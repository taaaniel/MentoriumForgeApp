import type { BadgeStatus } from '../../atoms/Badge';
import type { ButtonKind } from '../../atoms/Button';

export interface AgentCardAction {
  readonly label: string;
  readonly onPress: () => void;
  readonly kind?: ButtonKind;
  readonly accessibilityHint?: string;
  readonly disabled?: boolean;
  readonly loading?: boolean;
  readonly testID?: string;
}

export interface AgentCardProps {
  /** Figma "Title" — agent name. */
  readonly title: string;
  /** Figma "Eyebrow" — capability / level label, e.g. "B2 → C1". */
  readonly eyebrow?: string;
  /** Figma "Description" — specialty. */
  readonly description?: string;
  /** Text status (never colour only), e.g. "Sesja w toku". */
  readonly statusLabel?: string;
  readonly statusTone?: BadgeStatus;
  /** The one named primary target (handoff 4:25239), e.g. "Rozpocznij rozmowę". */
  readonly primaryAction?: AgentCardAction;
  readonly secondaryActions?: readonly AgentCardAction[];
  readonly loading?: boolean;
  readonly loadingLabel?: string;
  /** Disables the primary action and shows the connection text. */
  readonly offline?: boolean;
  readonly offlineLabel?: string;
  readonly testID?: string;
}

export interface AgentCardColors {
  readonly background: string;
  readonly border: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly description: string;
  readonly shadow: string;
}
