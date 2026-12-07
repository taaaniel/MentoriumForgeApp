import type { MessageCardContent } from '../EmptyState/EmptyState.types';

export interface ErrorMessageProps extends MessageCardContent {
  /**
   * The error blocks the current task. Announced assertively; otherwise
   * politely (handoff 4:25455 "Use polite announcements, assertive only if blocking").
   * @default false
   */
  readonly blocking?: boolean;
}
