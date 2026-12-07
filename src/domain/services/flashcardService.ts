import type { NewEntity, Repositories } from '../repositories';
import type {
  Deck,
  Flashcard,
  FlashcardStatus,
  FlashcardType,
  Id,
  IsoDateTime,
  ReviewItem,
  ReviewItemState,
  ReviewLogEntry,
  ReviewRating,
  ReviewSchedule,
  SrsSettings,
} from '../types';
import { type Clock, DomainError, systemClock } from './common';
import {
  clozeOrdinals,
  duplicateKey,
  expectedItemKeys,
  itemKeyString,
  type RenderedItem,
  renderReviewItem,
} from './flashcardContent';
import {
  createSchedulerCache,
  elapsedDaysSince,
  formatInterval,
  newSchedule,
  previewSchedules,
  retrievability,
  scheduleReview,
} from './fsrs';
import { type SrsSettingsPatch, validateSrsSettingsPatch } from './fsrsSettings';

/**
 * Flashcards + FSRS application service. Cards are the user-facing notes; each
 * active card is expanded into review items (see flashcardContent.expectedItemKeys)
 * that carry the FSRS schedule. Items are (re)materialised lazily: any card that
 * became `active` elsewhere (e.g. FeedbackService accepting an AI proposal) gets
 * its items on the next queue/stats call.
 *
 * "Today" is the device's local calendar day (midnight to midnight).
 */

export interface FlashcardServiceOptions {
  readonly clock?: Clock;
}

export interface CreateFlashcardInput {
  readonly deckId: Id;
  readonly type: FlashcardType;
  readonly front: string;
  readonly back: string;
  readonly tags?: readonly string[];
  /** Only kept for `code` cards. */
  readonly codeLanguage?: string | null;
  /** Default 'active' (manual cards); 'proposed' for suggestions. */
  readonly status?: Extract<FlashcardStatus, 'active' | 'proposed'>;
  readonly sourceConversationId?: Id | null;
  /** Skip duplicate detection (user explicitly confirmed). */
  readonly allowDuplicate?: boolean;
}

export interface FlashcardEdit {
  readonly type?: FlashcardType;
  readonly front?: string;
  readonly back?: string;
  readonly tags?: readonly string[];
  readonly codeLanguage?: string | null;
  readonly deckId?: Id;
}

export type QueueKind = 'learning' | 'review' | 'new';

export interface QueueEntry {
  readonly queue: QueueKind;
  readonly item: ReviewItem;
  readonly card: Flashcard;
  readonly rendered: RenderedItem;
}

export interface DueQueue {
  /** Learning (due now) → reviews (due today, limited) → new (limited). */
  readonly entries: readonly QueueEntry[];
  readonly counts: { readonly learning: number; readonly review: number; readonly new: number };
  /** Earliest later-today learning step (UI can wait for it); null if none. */
  readonly nextLearningDueAt: IsoDateTime | null;
  /** Remaining daily allowance after today's reviews. */
  readonly remaining: { readonly new: number; readonly review: number };
}

export interface IntervalPreview {
  readonly rating: ReviewRating;
  readonly dueAt: IsoDateTime;
  readonly state: ReviewItemState;
  readonly scheduledDays: number;
  /** e.g. '10 min', '4 d'. */
  readonly label: string;
}

export interface ReviewResult {
  readonly item: ReviewItem;
  readonly log: ReviewLogEntry;
}

export interface FlashcardStats {
  readonly cards: { readonly active: number; readonly proposed: number; readonly suspended: number };
  /** Active items by FSRS state (relearning counted in learning). */
  readonly items: { readonly new: number; readonly learning: number; readonly review: number };
  /** Items due by the end of today (learning + review, no limits applied). */
  readonly dueToday: number;
  /** What getDueQueue would show now (with limits). */
  readonly queue: DueQueue['counts'];
  readonly reviewedToday: number;
  /** Share of non-'again' answers on review-state items in the last 30 days; null without data. */
  readonly trueRetention30d: number | null;
  readonly reviewsCounted30d: number;
  /** Mean FSRS retrievability of review-state items now; null without data. */
  readonly averageRetrievability: number | null;
}

export class DuplicateFlashcardError extends DomainError {
  readonly existing: Flashcard;

  constructor(existing: Flashcard) {
    super('validation', 'Taka fiszka już istnieje w tej talii.');
    this.name = 'DuplicateFlashcardError';
    this.existing = existing;
  }
}

export interface FlashcardService {
  listDecks(): Promise<Deck[]>;
  createDeck(name: string, parentId?: Id | null): Promise<Deck>;
  renameDeck(id: Id, name: string): Promise<Deck>;
  /** Deletes the deck, subdecks and their cards. */
  deleteDeck(id: Id): Promise<void>;

  list(options?: { deckId?: Id; includeSubdecks?: boolean; statuses?: readonly FlashcardStatus[] }): Promise<Flashcard[]>;
  create(input: CreateFlashcardInput): Promise<Flashcard>;
  edit(id: Id, edit: FlashcardEdit): Promise<Flashcard>;
  delete(id: Id): Promise<void>;
  suspend(id: Id): Promise<Flashcard>;
  unsuspend(id: Id): Promise<Flashcard>;
  moveToDeck(ids: readonly Id[], deckId: Id): Promise<void>;
  setTags(id: Id, tags: readonly string[]): Promise<Flashcard>;
  findDuplicate(input: { deckId: Id; type: FlashcardType; front: string; excludeId?: Id }): Promise<Flashcard | null>;
  /** proposed → active (optionally with edits); creates review items. */
  accept(id: Id, edit?: FlashcardEdit): Promise<Flashcard>;
  /** proposed → rejected. */
  reject(id: Id): Promise<Flashcard>;
  /** Materialises missing / removes stale review items of active cards. */
  syncReviewItems(cardIds?: readonly Id[]): Promise<void>;
  itemsOf(cardId: Id): Promise<ReviewItem[]>;

  getDueQueue(options?: { deckId?: Id; now?: Date }): Promise<DueQueue>;
  review(itemId: Id, rating: ReviewRating, options?: { now?: Date; durationMs?: number | null }): Promise<ReviewResult>;
  previewIntervals(itemId: Id, options?: { now?: Date }): Promise<IntervalPreview[]>;
  /** Reverts the most recent review; null when there is nothing to undo. */
  undoLastReview(): Promise<ReviewItem | null>;
  getStats(options?: { deckId?: Id; now?: Date }): Promise<FlashcardStats>;

  getSettings(): Promise<SrsSettings>;
  updateSettings(patch: SrsSettingsPatch): Promise<SrsSettings>;
}

const DAY_MS = 86_400_000;

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function startOfNextLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
}

function scheduleOf(item: ReviewItem): ReviewSchedule {
  return {
    state: item.state,
    dueAt: item.dueAt,
    stability: item.stability,
    stabilityFast: item.stabilityFast,
    difficulty: item.difficulty,
    scheduledDays: item.scheduledDays,
    learningStep: item.learningStep,
    reps: item.reps,
    lapses: item.lapses,
    lastReviewAt: item.lastReviewAt,
  };
}

function cleanTags(tags: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of tags) {
    const tag = raw.trim().replace(/\s+/g, '-');
    if (!tag || seen.has(tag.toLowerCase())) continue;
    seen.add(tag.toLowerCase());
    out.push(tag);
  }
  return out;
}

function validateContent(type: FlashcardType, front: string, back: string): void {
  if (!front.trim()) throw new DomainError('validation', 'Przód fiszki nie może być pusty.');
  if (type === 'cloze') {
    if (clozeOrdinals(front).length === 0) {
      throw new DomainError('validation', 'Fiszka cloze wymaga co najmniej jednej luki, np. {{c1::odpowiedź}}.');
    }
    return;
  }
  if (!back.trim()) throw new DomainError('validation', 'Tył fiszki nie może być pusty.');
}

export function createFlashcardService(repos: Repositories, options: FlashcardServiceOptions = {}): FlashcardService {
  const clock = options.clock ?? systemClock;
  const schedulerFor = createSchedulerCache();

  async function mustCard(id: Id): Promise<Flashcard> {
    const card = await repos.flashcards.get(id);
    if (!card) throw new DomainError('not_found', `Fiszka ${id} nie istnieje.`);
    return card;
  }

  async function mustDeck(id: Id): Promise<Deck> {
    const deck = (await repos.flashcards.listDecks()).find((d) => d.id === id);
    if (!deck) throw new DomainError('not_found', `Talia ${id} nie istnieje.`);
    return deck;
  }

  /** The deck and all its descendants. */
  async function deckScope(deckId: Id): Promise<Set<Id>> {
    const decks = await repos.flashcards.listDecks();
    if (!decks.some((d) => d.id === deckId)) throw new DomainError('not_found', `Talia ${deckId} nie istnieje.`);
    const scope = new Set<Id>([deckId]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const d of decks) {
        if (d.parentId && scope.has(d.parentId) && !scope.has(d.id)) {
          scope.add(d.id);
          grew = true;
        }
      }
    }
    return scope;
  }

  async function cardsInScope(deckId: Id | undefined, statuses?: readonly FlashcardStatus[]): Promise<Flashcard[]> {
    const cards = await repos.flashcards.list(statuses ? { statuses } : undefined);
    if (deckId === undefined) return cards;
    const scope = await deckScope(deckId);
    return cards.filter((c) => scope.has(c.deckId));
  }

  async function findDuplicate(input: { deckId: Id; type: FlashcardType; front: string; excludeId?: Id }): Promise<Flashcard | null> {
    const key = duplicateKey(input.type, input.front);
    if (!key) return null;
    const cards = await repos.flashcards.list({ deckId: input.deckId, statuses: ['proposed', 'active', 'suspended'] });
    return cards.find((c) => c.id !== input.excludeId && duplicateKey(input.type, c.front) === key) ?? null;
  }

  /** Brings review items of the given cards in line with their type/content/status. */
  async function syncCards(cards: readonly Flashcard[]): Promise<void> {
    if (cards.length === 0) return;
    const items = await repos.reviews.listItems({ flashcardIds: cards.map((c) => c.id) });
    const byCard = new Map<Id, ReviewItem[]>();
    for (const item of items) byCard.set(item.flashcardId, [...(byCard.get(item.flashcardId) ?? []), item]);
    const toCreate: NewEntity<ReviewItem>[] = [];
    const toDelete: Id[] = [];
    const fresh = newSchedule(clock());
    for (const card of cards) {
      const existing = byCard.get(card.id) ?? [];
      if (card.status === 'proposed' || card.status === 'rejected') {
        toDelete.push(...existing.map((i) => i.id));
        continue;
      }
      // Suspended cards keep their items (and schedule) but never get new ones.
      if (card.status === 'suspended') continue;
      const expected = expectedItemKeys(card);
      const expectedKeys = new Set(expected.map(itemKeyString));
      const existingKeys = new Set(existing.map(itemKeyString));
      for (const item of existing) if (!expectedKeys.has(itemKeyString(item))) toDelete.push(item.id);
      for (const key of expected) {
        if (!existingKeys.has(itemKeyString(key))) toCreate.push({ flashcardId: card.id, kind: key.kind, ordinal: key.ordinal, ...fresh });
      }
    }
    if (toDelete.length > 0) await repos.reviews.deleteItems(toDelete);
    if (toCreate.length > 0) await repos.reviews.createItems(toCreate);
  }

  async function syncOne(id: Id): Promise<Flashcard> {
    const card = await mustCard(id);
    await syncCards([card]);
    return card;
  }

  async function settings(): Promise<SrsSettings> {
    return repos.reviews.getSettings();
  }

  async function buildQueue(deckId: Id | undefined, now: Date): Promise<{ queue: DueQueue; active: Flashcard[]; items: ReviewItem[] }> {
    const active = await cardsInScope(deckId, ['active']);
    await syncCards(active);
    const cardById = new Map(active.map((c) => [c.id, c]));
    const items = (await repos.reviews.listItems({ flashcardIds: active.map((c) => c.id) })).filter((i) => cardById.has(i.flashcardId));
    const cfg = await settings();
    const dayStart = startOfLocalDay(now);
    const dayEnd = startOfNextLocalDay(now);
    const todayLogs = await repos.reviews.listLogs({ since: dayStart.toISOString(), until: dayEnd.toISOString() });
    const newDone = todayLogs.filter((l) => l.prior.state === 'new').length;
    const reviewDone = todayLogs.filter((l) => l.prior.state === 'review').length;
    const remaining = { new: Math.max(0, cfg.dailyNewLimit - newDone), review: Math.max(0, cfg.dailyReviewLimit - reviewDone) };

    const nowIso = now.toISOString();
    const dayEndIso = dayEnd.toISOString();
    const byDue = (a: ReviewItem, b: ReviewItem) => (a.dueAt < b.dueAt ? -1 : a.dueAt > b.dueAt ? 1 : 0);
    const isLearning = (i: ReviewItem) => i.state === 'learning' || i.state === 'relearning';

    const learning = items.filter((i) => isLearning(i) && i.dueAt <= nowIso).sort(byDue);
    const laterLearning = items.filter((i) => isLearning(i) && i.dueAt > nowIso && i.dueAt < dayEndIso).sort(byDue);

    // Sibling burying: at most one review/new item per card per day.
    const busyCards = new Set<Id>([...learning.map((i) => i.flashcardId), ...todayLogs.map((l) => l.flashcardId)]);
    const pick = (candidates: ReviewItem[], limit: number): ReviewItem[] => {
      const out: ReviewItem[] = [];
      for (const item of candidates) {
        if (out.length >= limit) break;
        if (busyCards.has(item.flashcardId)) continue;
        busyCards.add(item.flashcardId);
        out.push(item);
      }
      return out;
    };
    const reviews = pick(items.filter((i) => i.state === 'review' && i.dueAt < dayEndIso).sort(byDue), remaining.review);
    const cardOrder = new Map(active.map((c, index) => [c.id, index]));
    const newItems = pick(
      items
        .filter((i) => i.state === 'new')
        .sort((a, b) => (cardOrder.get(a.flashcardId) ?? 0) - (cardOrder.get(b.flashcardId) ?? 0) || a.ordinal - b.ordinal),
      remaining.new,
    );

    const entry = (queue: QueueKind) => (item: ReviewItem): QueueEntry => {
      const card = cardById.get(item.flashcardId);
      if (!card) throw new DomainError('invalid_state', `Brak fiszki dla elementu ${item.id}.`);
      return { queue, item, card, rendered: renderReviewItem(card, item) };
    };
    return {
      active,
      items,
      queue: {
        entries: [...learning.map(entry('learning')), ...reviews.map(entry('review')), ...newItems.map(entry('new'))],
        counts: { learning: learning.length, review: reviews.length, new: newItems.length },
        nextLearningDueAt: laterLearning[0]?.dueAt ?? null,
        remaining,
      },
    };
  }

  async function mustReviewable(itemId: Id): Promise<{ item: ReviewItem; card: Flashcard }> {
    const item = await repos.reviews.getItem(itemId);
    if (!item) throw new DomainError('not_found', `Element powtórki ${itemId} nie istnieje.`);
    const card = await mustCard(item.flashcardId);
    if (card.status !== 'active') throw new DomainError('invalid_state', 'Tej fiszki nie można teraz powtarzać.');
    return { item, card };
  }

  return {
    listDecks: () => repos.flashcards.listDecks(),

    async createDeck(name, parentId = null) {
      const trimmed = name.trim();
      if (!trimmed) throw new DomainError('validation', 'Nazwa talii nie może być pusta.');
      if (parentId) await mustDeck(parentId);
      return repos.flashcards.createDeck({ name: trimmed, parentId });
    },

    async renameDeck(id, name) {
      const trimmed = name.trim();
      if (!trimmed) throw new DomainError('validation', 'Nazwa talii nie może być pusta.');
      await mustDeck(id);
      return repos.flashcards.updateDeck(id, { name: trimmed });
    },

    async deleteDeck(id) {
      await mustDeck(id);
      await repos.flashcards.deleteDeck(id);
    },

    async list(opts) {
      if (opts?.deckId !== undefined && opts.includeSubdecks === false) {
        return repos.flashcards.list({ deckId: opts.deckId, statuses: opts.statuses });
      }
      return cardsInScope(opts?.deckId, opts?.statuses);
    },

    async create(input) {
      await mustDeck(input.deckId);
      validateContent(input.type, input.front, input.back);
      if (!input.allowDuplicate) {
        const dup = await findDuplicate({ deckId: input.deckId, type: input.type, front: input.front });
        if (dup) throw new DuplicateFlashcardError(dup);
      }
      const card = await repos.flashcards.create({
        deckId: input.deckId,
        type: input.type,
        front: input.front.trim(),
        back: input.back.trim(),
        tags: cleanTags(input.tags ?? []),
        status: input.status ?? 'active',
        sourceConversationId: input.sourceConversationId ?? null,
        codeLanguage: input.type === 'code' ? input.codeLanguage?.trim() || null : null,
      });
      await syncCards([card]);
      return card;
    },

    async edit(id, edit) {
      const card = await mustCard(id);
      const type = edit.type ?? card.type;
      const front = edit.front?.trim() ?? card.front;
      const back = edit.back?.trim() ?? card.back;
      validateContent(type, front, back);
      if (edit.deckId !== undefined && edit.deckId !== card.deckId) await mustDeck(edit.deckId);
      const codeLanguage = type === 'code' ? (edit.codeLanguage !== undefined ? edit.codeLanguage?.trim() || null : (card.codeLanguage ?? null)) : null;
      const updated = await repos.flashcards.update(id, {
        type,
        front,
        back,
        codeLanguage,
        ...(edit.tags ? { tags: cleanTags(edit.tags) } : {}),
        ...(edit.deckId !== undefined ? { deckId: edit.deckId } : {}),
      });
      await syncCards([updated]);
      return updated;
    },

    async delete(id) {
      await repos.flashcards.delete(id);
    },

    async suspend(id) {
      const card = await mustCard(id);
      if (card.status !== 'active') throw new DomainError('invalid_state', 'Zawiesić można tylko aktywną fiszkę.');
      return repos.flashcards.update(id, { status: 'suspended' });
    },

    async unsuspend(id) {
      const card = await mustCard(id);
      if (card.status !== 'suspended') throw new DomainError('invalid_state', 'Fiszka nie jest zawieszona.');
      const updated = await repos.flashcards.update(id, { status: 'active' });
      await syncCards([updated]);
      return updated;
    },

    async moveToDeck(ids, deckId) {
      await mustDeck(deckId);
      for (const id of ids) {
        await mustCard(id);
        await repos.flashcards.update(id, { deckId });
      }
    },

    async setTags(id, tags) {
      await mustCard(id);
      return repos.flashcards.update(id, { tags: cleanTags(tags) });
    },

    findDuplicate,

    async accept(id, edit) {
      const card = await mustCard(id);
      if (card.status !== 'proposed') throw new DomainError('invalid_state', 'Ta fiszka nie jest propozycją.');
      const type = edit?.type ?? card.type;
      const front = edit?.front?.trim() ?? card.front;
      const back = edit?.back?.trim() ?? card.back;
      validateContent(type, front, back);
      const updated = await repos.flashcards.update(id, {
        status: 'active',
        type,
        front,
        back,
        ...(edit?.tags ? { tags: cleanTags(edit.tags) } : {}),
        ...(edit?.deckId ? { deckId: (await mustDeck(edit.deckId)).id } : {}),
        ...(type === 'code' && edit?.codeLanguage !== undefined ? { codeLanguage: edit.codeLanguage } : {}),
      });
      await syncCards([updated]);
      return updated;
    },

    async reject(id) {
      const card = await mustCard(id);
      if (card.status !== 'proposed') throw new DomainError('invalid_state', 'Ta fiszka nie jest propozycją.');
      const updated = await repos.flashcards.update(id, { status: 'rejected' });
      await syncCards([updated]);
      return updated;
    },

    async syncReviewItems(cardIds) {
      if (cardIds) {
        for (const id of cardIds) await syncOne(id);
        return;
      }
      await syncCards(await repos.flashcards.list({ statuses: ['active', 'rejected'] }));
    },

    async itemsOf(cardId) {
      await mustCard(cardId);
      return repos.reviews.listItems({ flashcardIds: [cardId] });
    },

    async getDueQueue(opts) {
      return (await buildQueue(opts?.deckId, opts?.now ?? clock())).queue;
    },

    async review(itemId, rating, opts) {
      const now = opts?.now ?? clock();
      const { item } = await mustReviewable(itemId);
      const scheduler = await schedulerFor(await settings());
      const prior = scheduleOf(item);
      const { schedule } = scheduleReview(scheduler, prior, item.id, rating, now);
      const durationMs = opts?.durationMs ?? null;
      return repos.reviews.recordReview(item.id, schedule, {
        reviewItemId: item.id,
        flashcardId: item.flashcardId,
        rating,
        reviewedAt: now.toISOString(),
        durationMs: durationMs === null ? null : Math.max(0, Math.round(durationMs)),
        elapsedDays: elapsedDaysSince(prior.lastReviewAt, now),
        prior,
        stateAfter: schedule.state,
        dueAfter: schedule.dueAt,
        scheduledDaysAfter: schedule.scheduledDays,
      });
    },

    async previewIntervals(itemId, opts) {
      const now = opts?.now ?? clock();
      const { item } = await mustReviewable(itemId);
      const scheduler = await schedulerFor(await settings());
      return previewSchedules(scheduler, scheduleOf(item), item.id, now).map(({ rating, schedule }) => ({
        rating,
        dueAt: schedule.dueAt,
        state: schedule.state,
        scheduledDays: schedule.scheduledDays,
        label: formatInterval(now, schedule.dueAt),
      }));
    },

    async undoLastReview() {
      const last = await repos.reviews.lastLog();
      if (!last) return null;
      return repos.reviews.revertReview(last.id);
    },

    async getStats(opts) {
      const now = opts?.now ?? clock();
      const { queue, items } = await buildQueue(opts?.deckId, now);
      const all = await cardsInScope(opts?.deckId);
      const count = (status: FlashcardStatus) => all.filter((c) => c.status === status).length;
      const dayEndIso = startOfNextLocalDay(now).toISOString();
      const todayLogs = await repos.reviews.listLogs({
        since: startOfLocalDay(now).toISOString(),
        until: dayEndIso,
      });
      const scopeIds = new Set(all.map((c) => c.id));
      const recent = (await repos.reviews.listLogs({ since: new Date(now.getTime() - 30 * DAY_MS).toISOString(), until: now.toISOString() }))
        .filter((l) => scopeIds.has(l.flashcardId) && l.prior.state === 'review');
      const passed = recent.filter((l) => l.rating !== 'again').length;
      const reviewItems = items.filter((i) => i.state === 'review');
      let averageRetrievability: number | null = null;
      if (reviewItems.length > 0) {
        const scheduler = await schedulerFor(await settings());
        const values = reviewItems.map((i) => retrievability(scheduler, scheduleOf(i), now)).filter((r): r is number => r !== null);
        averageRetrievability = values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : null;
      }
      return {
        cards: { active: count('active'), proposed: count('proposed'), suspended: count('suspended') },
        items: {
          new: items.filter((i) => i.state === 'new').length,
          learning: items.filter((i) => i.state === 'learning' || i.state === 'relearning').length,
          review: reviewItems.length,
        },
        dueToday: items.filter((i) => i.state !== 'new' && i.dueAt < dayEndIso).length,
        queue: queue.counts,
        reviewedToday: todayLogs.filter((l) => scopeIds.has(l.flashcardId)).length,
        trueRetention30d: recent.length > 0 ? passed / recent.length : null,
        reviewsCounted30d: recent.length,
        averageRetrievability,
      };
    },

    getSettings: settings,

    async updateSettings(patch) {
      return repos.reviews.updateSettings(validateSrsSettingsPatch(patch));
    },
  };
}
