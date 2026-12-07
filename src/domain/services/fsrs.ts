import { DefaultScheduler, Rating, State, type DefaultSchedulerCardInput } from 'ts-fsrs';

import type { IsoDateTime, ReviewItemState, ReviewRating, ReviewSchedule, SrsSettings } from '../types';

/**
 * Thin adapter over ts-fsrs v6 (FSRS-7 model). The algorithm itself is never
 * reimplemented here — this file only converts between the persisted
 * `ReviewSchedule` (ISO strings, string enums) and ts-fsrs cards (Dates, numeric
 * enums), and builds a scheduler from the user's SRS settings.
 *
 * The FSRS model version is pinned so a library default change cannot silently
 * reinterpret stored memory states.
 */

export const FSRS_MODEL_VERSION = 'FSRS-7';

export type FsrsScheduler = DefaultScheduler<'FSRS-7'>;
type FsrsCardInput = DefaultSchedulerCardInput<'FSRS-7'>;

export const REVIEW_RATINGS: readonly ReviewRating[] = ['again', 'hard', 'good', 'easy'];

const RATING_TO_GRADE = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
} as const satisfies Record<ReviewRating, Rating>;

const STATE_TO_FSRS: Record<ReviewItemState, State> = {
  new: State.New,
  learning: State.Learning,
  review: State.Review,
  relearning: State.Relearning,
};

function stateFromFsrs(state: number): ReviewItemState {
  switch (state) {
    case State.Learning:
      return 'learning';
    case State.Review:
      return 'review';
    case State.Relearning:
      return 'relearning';
    default:
      return 'new';
  }
}

const DAY_MS = 86_400_000;

/** Schedule of a never-reviewed item (same values as scheduler.newCard()). */
export function newSchedule(now: Date): ReviewSchedule {
  return {
    state: 'new',
    dueAt: now.toISOString(),
    stability: 0,
    stabilityFast: 0,
    difficulty: 0,
    scheduledDays: 0,
    learningStep: 0,
    reps: 0,
    lapses: 0,
    lastReviewAt: null,
  };
}

export interface FsrsSchedulerOptions {
  readonly desiredRetention: number;
  readonly maximumIntervalDays: number;
}

/** Builds a (deterministic, fuzz-free) scheduler. ts-fsrs v6 constructs schedulers asynchronously. */
export function createFsrsScheduler(settings: FsrsSchedulerOptions): Promise<FsrsScheduler> {
  return DefaultScheduler({
    version: FSRS_MODEL_VERSION,
    desiredRetention: settings.desiredRetention,
    maximumInterval: settings.maximumIntervalDays,
    enableFuzz: false,
  });
}

/** Caches one scheduler per (retention, max interval) pair. */
export function createSchedulerCache(): (settings: Pick<SrsSettings, 'desiredRetention' | 'maximumIntervalDays'>) => Promise<FsrsScheduler> {
  const cache = new Map<string, Promise<FsrsScheduler>>();
  return (settings) => {
    const key = `${settings.desiredRetention}|${settings.maximumIntervalDays}`;
    let scheduler = cache.get(key);
    if (!scheduler) {
      scheduler = createFsrsScheduler(settings);
      cache.set(key, scheduler);
    }
    return scheduler;
  };
}

function toFsrsCard(schedule: ReviewSchedule, itemId: string): FsrsCardInput {
  return {
    cardId: itemId,
    state: STATE_TO_FSRS[schedule.state],
    scheduleStatus: schedule.state === 'new' ? 'new' : schedule.state === 'review' ? 'review' : 'learning',
    dueAt: new Date(schedule.dueAt),
    lastReviewAt: schedule.lastReviewAt ? new Date(schedule.lastReviewAt) : null,
    stability: schedule.stability,
    stabilityFast: schedule.stabilityFast,
    difficulty: schedule.difficulty,
    scheduledDays: schedule.scheduledDays,
    learningStep: schedule.learningStep,
    reps: schedule.reps,
    lapses: schedule.lapses,
  };
}

interface FsrsCardOutput {
  readonly state: number;
  readonly dueAt: Date;
  readonly lastReviewAt: Date | null;
  readonly stability: number;
  readonly stabilityFast: number;
  readonly difficulty: number;
  readonly scheduledDays: number;
  readonly learningStep: number;
  readonly reps: number;
  readonly lapses: number;
}

function fromFsrsCard(card: FsrsCardOutput): ReviewSchedule {
  return {
    state: stateFromFsrs(card.state),
    dueAt: card.dueAt.toISOString(),
    stability: card.stability,
    stabilityFast: card.stabilityFast,
    difficulty: card.difficulty,
    scheduledDays: card.scheduledDays,
    learningStep: card.learningStep,
    reps: card.reps,
    lapses: card.lapses,
    lastReviewAt: card.lastReviewAt ? card.lastReviewAt.toISOString() : null,
  };
}

/** Days (fractional) since the last review; 0 for a new item. */
export function elapsedDaysSince(lastReviewAt: IsoDateTime | null, now: Date): number {
  if (!lastReviewAt) return 0;
  return Math.max(0, (now.getTime() - new Date(lastReviewAt).getTime()) / DAY_MS);
}

export interface ScheduledOutcome {
  readonly rating: ReviewRating;
  readonly schedule: ReviewSchedule;
}

/** Applies one rating. Pure w.r.t. the input schedule. */
export function scheduleReview(
  scheduler: FsrsScheduler,
  schedule: ReviewSchedule,
  itemId: string,
  rating: ReviewRating,
  now: Date,
): ScheduledOutcome {
  const result = scheduler.review({ card: toFsrsCard(schedule, itemId), grade: RATING_TO_GRADE[rating], now });
  return { rating, schedule: fromFsrsCard(result.card) };
}

/** Outcomes for all four buttons (Again, Hard, Good, Easy). */
export function previewSchedules(
  scheduler: FsrsScheduler,
  schedule: ReviewSchedule,
  itemId: string,
  now: Date,
): ScheduledOutcome[] {
  return REVIEW_RATINGS.map((rating) => scheduleReview(scheduler, schedule, itemId, rating, now));
}

/** Probability of recall right now for a reviewed item (0–1); null for new items. */
export function retrievability(scheduler: FsrsScheduler, schedule: ReviewSchedule, now: Date): number | null {
  if (schedule.state === 'new' || !schedule.lastReviewAt) return null;
  const card = toFsrsCard(schedule, 'r');
  return scheduler.model.forgettingCurve(card, elapsedDaysSince(schedule.lastReviewAt, now));
}

/** Compact interval label for answer buttons: '1 min', '10 min', '5 h', '4 d', '3 mies.', '1,5 r.'. */
export function formatInterval(fromIso: IsoDateTime | Date, toIso: IsoDateTime | Date): string {
  const from = typeof fromIso === 'string' ? new Date(fromIso) : fromIso;
  const to = typeof toIso === 'string' ? new Date(toIso) : toIso;
  const minutes = Math.max(0, (to.getTime() - from.getTime()) / 60_000);
  if (minutes < 60) return `${Math.max(1, Math.round(minutes))} min`;
  const hours = minutes / 60;
  if (hours < 24) return `${Math.round(hours)} h`;
  const days = hours / 24;
  if (days < 30) return `${Math.round(days)} d`;
  if (days < 365) return `${Math.round(days / 30)} mies.`;
  const years = Math.round((days / 365) * 10) / 10;
  return `${String(years).replace('.', ',')} r.`;
}
