import type { Repositories } from '../repositories';
import type { AnalysisMistake, Flashcard, Id } from '../types';
import { DomainError } from './common';
import { duplicateKey } from './flashcardContent';
import { getOrCreateDefaultDeck } from './seed';

/**
 * "Make flashcards from my mistakes": turns the mistakes of a conversation's
 * feedback (user-edited version if present) into `proposed` basic cards. AI
 * never activates cards — the user accepts them (decision D6). Duplicates of
 * existing cards in the target deck, and repeated mistakes, are skipped.
 */

export interface CardsFromMistakesOptions {
  /** Target deck (default: the app's default deck). */
  readonly deckId?: Id;
  /** Front text for a mistake (default: `Popraw: <original>`). */
  readonly formatFront?: (mistake: AnalysisMistake) => string;
  readonly extraTags?: readonly string[];
}

export interface CardsFromMistakesResult {
  readonly created: readonly Flashcard[];
  /** Indexes (in the mistakes list) skipped as duplicates or empty. */
  readonly skipped: readonly number[];
}

export const defaultMistakeFront = (mistake: AnalysisMistake): string => `Popraw: ${mistake.original.trim()}`;

function mistakeBack(mistake: AnalysisMistake): string {
  const explanation = mistake.explanation.trim();
  return explanation ? `${mistake.correction.trim()}\n\n${explanation}` : mistake.correction.trim();
}

function topicTags(topic: string | undefined): string[] {
  if (!topic) return [];
  return topic
    .split('>')
    .map((part) => part.trim().replace(/\s+/g, '-'))
    .filter(Boolean);
}

export async function createCardsFromMistakes(
  repos: Repositories,
  conversationId: Id,
  options: CardsFromMistakesOptions = {},
): Promise<CardsFromMistakesResult> {
  const conversation = await repos.conversations.get(conversationId);
  if (!conversation) throw new DomainError('not_found', `Rozmowa ${conversationId} nie istnieje.`);
  const feedback = await repos.feedback.getByConversation(conversationId);
  if (!feedback) throw new DomainError('not_found', 'Ta rozmowa nie ma jeszcze feedbacku.');
  const mistakes = (feedback.edited ?? feedback.original).mistakes;

  let deckId = options.deckId;
  if (deckId === undefined) {
    deckId = (await getOrCreateDefaultDeck(repos)).id;
  } else if (!(await repos.flashcards.listDecks()).some((d) => d.id === deckId)) {
    throw new DomainError('not_found', `Talia ${deckId} nie istnieje.`);
  }
  const formatFront = options.formatFront ?? defaultMistakeFront;
  const existing = await repos.flashcards.list({ deckId, statuses: ['proposed', 'active', 'suspended'] });
  const keys = new Set(existing.map((c) => duplicateKey('basic', c.front)));

  const created: Flashcard[] = [];
  const skipped: number[] = [];
  for (const [index, mistake] of mistakes.entries()) {
    const front = formatFront(mistake).trim();
    const key = duplicateKey('basic', front);
    if (!key || !mistake.correction.trim() || keys.has(key)) {
      skipped.push(index);
      continue;
    }
    keys.add(key);
    created.push(
      await repos.flashcards.create({
        deckId,
        type: 'basic',
        front,
        back: mistakeBack(mistake),
        tags: [...new Set(['mistake', ...topicTags(mistake.topic), ...(options.extraTags ?? [])])],
        status: 'proposed',
        sourceConversationId: conversationId,
        codeLanguage: null,
      }),
    );
  }
  return { created, skipped };
}
