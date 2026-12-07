import type { ViewProps } from 'react-native';

export type FlashcardKind = 'text' | 'code';

/**
 * Figma Flashcard component 4:22992 (compact card) and the review card in
 * Screen / Flashcards · Back (13:2597): deck chip, large front, divider, answer, divider, notes.
 */
export interface FlashcardProps extends Omit<ViewProps, 'children' | 'style' | 'accessible' | 'accessibilityLabel'> {
  /** Deck / category label shown in the chip, e.g. "English · Chunks". */
  readonly deckLabel?: string;
  /** Question side (cloze: text with the deletion already blanked by the domain). */
  readonly prompt: string;
  /** Answer side; only rendered when `revealed`. */
  readonly answer?: string;
  /** Extra notes shown with the answer. */
  readonly extra?: string | null;
  /** `code` renders prompt/answer monospace (typography.code). @default 'text' */
  readonly kind?: FlashcardKind;
  /** Language tag of a code card, shown as a small label. */
  readonly codeLanguage?: string | null;
  /** Shows the answer part. @default false */
  readonly revealed?: boolean;
  /** Labels for the visually hidden sections (PL by default). */
  readonly labels?: { readonly question: string; readonly answer: string };
  readonly testID?: string;
}
