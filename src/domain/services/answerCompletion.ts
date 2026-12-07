import { ANSWER_END_MARKERS } from '../templates/agents';
import { normalizeText } from './common';

/**
 * Interview answer-completion convention (used by voice mode to decide when to
 * send the transcript, and by the UI to show a hint):
 * - 'explicit'   – the answer ends with "koniec odpowiedzi" / "done"
 * - 'likely'     – no marker, but ends like a finished thought (., !, ?, code block)
 * - 'incomplete' – trails off ("…", ",", "-", conjunction) or is empty
 * The LLM applies the same rules (see the frontend-interview skill).
 */
export type AnswerCompletion = 'explicit' | 'likely' | 'incomplete';

const TRAILING_CONJUNCTIONS = ['i', 'oraz', 'ale', 'bo', 'czyli', 'że', 'and', 'but', 'because', 'so', 'or', 'which'];

export function detectAnswerCompletion(text: string): AnswerCompletion {
  const trimmed = text.trim();
  if (!trimmed) return 'incomplete';
  const normalized = normalizeText(trimmed);
  if (ANSWER_END_MARKERS.some((m) => normalized === m || normalized.endsWith(` ${m}`))) return 'explicit';
  if (/(\.\.\.|…|[,:;\-–—])$/.test(trimmed)) return 'incomplete';
  const lastWord = trimmed.split(/\s+/).pop()?.toLowerCase().replace(/[^\p{L}]/gu, '') ?? '';
  if (TRAILING_CONJUNCTIONS.includes(lastWord)) return 'incomplete';
  if (/[.!?)`]$/.test(trimmed)) return 'likely';
  return 'incomplete';
}

/** Removes a trailing end marker so it is not stored as part of the answer. */
export function stripAnswerEndMarker(text: string): string {
  let result = text.trim();
  for (const marker of ANSWER_END_MARKERS) {
    const re = new RegExp(`[\\s,.;:!–-]*${marker}[\\s.!]*$`, 'i');
    result = result.replace(re, '');
  }
  return result.trim();
}
