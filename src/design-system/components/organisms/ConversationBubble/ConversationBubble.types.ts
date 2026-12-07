/** Who wrote the message. Figma property "Speaker": Agent / Learner (4:23045). */
export type ConversationSpeaker = 'agent' | 'learner';

/** Mirrors the domain message status (complete / pending / failed / cancelled). */
export type ConversationBubbleStatus = 'complete' | 'pending' | 'failed' | 'cancelled';

export interface ConversationBubbleProps {
  readonly speaker: ConversationSpeaker;
  /** Visible speaker label (Figma "Speaker name"); also starts the accessible name. */
  readonly speakerName: string;
  readonly message: string;
  readonly status?: ConversationBubbleStatus;
  /** Reason shown for failed / cancelled replies. */
  readonly errorText?: string | null;
  /** User note attached to the message. */
  readonly comment?: string | null;
  /** Retry action for failed / cancelled replies (hidden when undefined). */
  readonly onRetry?: () => void;
  /** Long press (and the matching accessibility action) — e.g. "add a comment". */
  readonly onLongPress?: () => void;
  readonly labels?: Partial<ConversationBubbleLabels>;
  readonly testID?: string;
}

export interface ConversationBubbleLabels {
  /** Shown instead of the text while the reply is generated. */
  readonly pending: string;
  readonly failed: string;
  readonly cancelled: string;
  readonly retry: string;
  readonly commentPrefix: string;
  /** Accessibility action name for `onLongPress`. */
  readonly longPressAction: string;
}

export interface ConversationBubbleColors {
  readonly background: string;
  readonly speaker: string;
  readonly message: string;
  readonly meta: string;
}
