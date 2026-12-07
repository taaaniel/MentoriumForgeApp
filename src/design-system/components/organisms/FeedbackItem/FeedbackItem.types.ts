import type { ReactNode } from 'react';

export type FeedbackProvenance = 'ai' | 'user';
export type FeedbackDecision = 'pending' | 'accepted' | 'rejected';

export interface FeedbackItemLabels {
  readonly ai: string;
  readonly user: string;
  readonly pending: string;
  readonly accepted: string;
  readonly rejected: string;
  readonly accept: string;
  readonly reject: string;
}

export interface FeedbackItemProps {
  /** Figma "Eyebrow" — provenance / category, e.g. "Proponowana fiszka". */
  readonly eyebrow: string;
  readonly title: string;
  readonly description?: string;
  /** Extra content (e.g. original → correction). */
  readonly children?: ReactNode;
  /** Labels the AI original vs the user-edited version (handoff 4:25383). */
  readonly provenance?: FeedbackProvenance;
  /** Suggestion state; Accept / Reject are shown only while pending. */
  readonly decision?: FeedbackDecision;
  readonly onAccept?: () => void;
  readonly onReject?: () => void;
  readonly busy?: boolean;
  readonly labels?: Partial<FeedbackItemLabels>;
  readonly testID?: string;
}

export interface FeedbackItemColors {
  readonly background: string;
  readonly border: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly description: string;
}
