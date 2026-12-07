import type { ReactNode } from 'react';

import type { BadgeStatus } from '../../atoms/Badge';
import type { ButtonKind } from '../../atoms/Button';

/** Passive status label shown under the texts (never colour-only: the label carries the meaning). */
export interface MemoryItemBadge {
  readonly label: string;
  /** @default 'info' */
  readonly status?: BadgeStatus;
}

/**
 * Secondary action rendered as its own Button (separately focusable, 48 dp).
 * Handoff 4:25365: "keep names and actions visible".
 */
export interface MemoryItemAction {
  /** Stable key, also used as testID suffix (`<testID>-action-<key>`). */
  readonly key: string;
  readonly label: string;
  readonly onPress: () => void;
  /** @default 'ghost' */
  readonly kind?: ButtonKind;
  /** Overrides the accessible name (e.g. "Usuń wspomnienie: <treść>"). */
  readonly accessibilityLabel?: string;
  readonly accessibilityHint?: string;
  readonly disabled?: boolean;
  readonly loading?: boolean;
}

/**
 * Mentorium Forge MemoryItem — Figma component "MemoryItem" (4:23004), handoff 4:25365.
 * Anatomy: eyebrow (source or state) · title · description (context text).
 * Badges, actions and the inline editor slot come from the handoff rules
 * (story names Proposed, Approved, Pinned, Locked, Conflict); they are not drawn
 * on the Figma component and their placement is PENDING DESIGN APPROVAL.
 */
export interface MemoryItemProps {
  /** Figma "Eyebrow" — origin / state, e.g. "Propozycja AI". Required: always show origin. */
  readonly eyebrow: string;
  /** Figma "Title" (MF / Title Medium). Wraps, never truncated. */
  readonly title: string;
  /** Figma "Description" (MF / Body Small, text.secondary) — the memory content. */
  readonly description?: string;
  readonly badges?: readonly MemoryItemBadge[];
  readonly actions?: readonly MemoryItemAction[];
  /** Inline editor (e.g. Input + Save/Cancel). When set it replaces description, badges and actions. */
  readonly editor?: ReactNode;
  /** Applied to the card; `-action-<key>` marks action buttons. */
  readonly testID?: string;
}

export interface MemoryItemAppearance {
  readonly background: string;
  readonly border: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly description: string;
}
