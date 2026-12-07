import type { SessionFeedback, SuggestionDecision, SuggestionKey } from '@/domain';

import { feedbackStrings as t } from './strings';

export interface SuggestionRow {
  readonly key: SuggestionKey;
  readonly eyebrow: string;
  readonly title: string;
  readonly description?: string;
  readonly decision: SuggestionDecision;
  /** True when the user edited this suggestion's text. */
  readonly edited: boolean;
}

/**
 * Suggestions that were stored as proposals (keys present in `decisions`;
 * duplicates skipped by the analysis have no key). Text comes from the edited
 * version of the same index when present.
 */
export function buildSuggestions(feedback: SessionFeedback): SuggestionRow[] {
  const { original, edited, decisions } = feedback;
  const rows: SuggestionRow[] = [];
  const decisionOf = (key: SuggestionKey) => decisions[key];

  original.memoryUpdates.forEach((item, i) => {
    const key: SuggestionKey = `memory:${i}`;
    const decision = decisionOf(key);
    if (!decision) return;
    const e = edited?.memoryUpdates[i];
    const value = e ?? item;
    rows.push({ key, eyebrow: value.scope === 'global' ? t.memoryGlobal : t.memoryAgent, title: value.content, decision, edited: Boolean(e && e.content !== item.content) });
  });
  original.flashcards.forEach((card, i) => {
    const key: SuggestionKey = `flashcard:${i}`;
    const decision = decisionOf(key);
    if (!decision) return;
    const e = edited?.flashcards[i];
    const value = e ?? card;
    rows.push({ key, eyebrow: t.flashcard, title: value.front, description: value.back, decision, edited: Boolean(e && (e.front !== card.front || e.back !== card.back)) });
  });
  original.goals.forEach((goal, i) => {
    const key: SuggestionKey = `goal:${i}`;
    const decision = decisionOf(key);
    if (!decision) return;
    const title = edited?.goals[i] ?? goal;
    rows.push({ key, eyebrow: t.goal, title, decision, edited: title !== goal });
  });
  return rows;
}

export function pendingCount(feedback: SessionFeedback): number {
  return Object.values(feedback.decisions).filter((d) => d === 'pending').length;
}

/** "a, b ,, c" → ['a', 'b', 'c'] */
export function splitList(text: string, separator: RegExp = /[,\n]/): string[] {
  return text
    .split(separator)
    .map((s) => s.trim())
    .filter(Boolean);
}
