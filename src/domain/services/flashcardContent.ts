import type { Flashcard, FlashcardType, ReviewItem, ReviewItemKind } from '../types';
import { normalizeText } from './common';

/**
 * Pure helpers for flashcard content: cloze parsing (Anki syntax
 * `{{c1::answer}}` / `{{c1::answer::hint}}`), review-item expansion per card
 * type, prompt/answer rendering and duplicate keys.
 */

const CLOZE_RE = /\{\{c(\d+)::([\s\S]*?)(?:::([\s\S]*?))?\}\}/g;

export interface ClozeDeletion {
  readonly ordinal: number;
  readonly answer: string;
  readonly hint: string | null;
}

export function parseCloze(text: string): ClozeDeletion[] {
  const out: ClozeDeletion[] = [];
  for (const match of text.matchAll(CLOZE_RE)) {
    out.push({ ordinal: Number(match[1]), answer: match[2] ?? '', hint: match[3] ?? null });
  }
  return out;
}

/** Distinct cloze numbers in ascending order (c0 is ignored, as in Anki). */
export function clozeOrdinals(text: string): number[] {
  return [...new Set(parseCloze(text).map((c) => c.ordinal).filter((n) => n > 0))].sort((a, b) => a - b);
}

export interface ItemKey {
  readonly kind: ReviewItemKind;
  readonly ordinal: number;
}

export const itemKeyString = (key: ItemKey): string => `${key.kind}:${key.ordinal}`;

/**
 * Review items a card should have. A cloze card without valid deletions (e.g.
 * an AI proposal) falls back to a single forward item so it is still studyable.
 */
export function expectedItemKeys(card: Pick<Flashcard, 'type' | 'front'>): ItemKey[] {
  switch (card.type) {
    case 'reversed':
      return [
        { kind: 'forward', ordinal: 0 },
        { kind: 'reverse', ordinal: 0 },
      ];
    case 'cloze': {
      const ordinals = clozeOrdinals(card.front);
      return ordinals.length > 0 ? ordinals.map((ordinal) => ({ kind: 'cloze', ordinal })) : [{ kind: 'forward', ordinal: 0 }];
    }
    default:
      return [{ kind: 'forward', ordinal: 0 }];
  }
}

export const CLOZE_BLANK = '[...]';

/** Text with deletion `ordinal` blanked (hint shown as `[hint]`) and the others revealed. */
export function renderClozePrompt(text: string, ordinal: number): string {
  return text.replace(CLOZE_RE, (_m, n: string, answer: string, hint: string | undefined) =>
    Number(n) === ordinal ? (hint ? `[${hint}]` : CLOZE_BLANK) : answer,
  );
}

/** Text with every deletion revealed. */
export function renderClozeAnswer(text: string): string {
  return text.replace(CLOZE_RE, (_m, _n: string, answer: string) => answer);
}

export interface RenderedItem {
  /** Question side. */
  readonly prompt: string;
  /** Answer side. */
  readonly answer: string;
  /** Extra notes shown with the answer (cloze: card.back). */
  readonly extra: string | null;
  /** Language tag for code cards (syntax highlighting). */
  readonly codeLanguage: string | null;
}

export function renderReviewItem(card: Flashcard, item: Pick<ReviewItem, 'kind' | 'ordinal'>): RenderedItem {
  const codeLanguage = card.type === 'code' ? (card.codeLanguage ?? null) : null;
  if (item.kind === 'reverse') return { prompt: card.back, answer: card.front, extra: null, codeLanguage };
  if (item.kind === 'cloze') {
    return {
      prompt: renderClozePrompt(card.front, item.ordinal),
      answer: renderClozeAnswer(card.front),
      extra: card.back.trim() ? card.back : null,
      codeLanguage,
    };
  }
  return { prompt: card.front, answer: card.back, extra: null, codeLanguage };
}

/**
 * Duplicate key of a card front. Code cards keep operators/punctuation (only
 * whitespace and case are normalised); others use `normalizeText`.
 */
export function duplicateKey(type: FlashcardType, front: string): string {
  if (type === 'code') return front.replace(/\s+/g, ' ').trim().toLowerCase();
  return normalizeText(type === 'cloze' ? renderClozeAnswer(front) : front);
}
