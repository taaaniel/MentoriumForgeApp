import { useCallback, useEffect, useRef, useState } from 'react';

import { useAppServices } from '@/app-services';
import { errorMessage, type DueQueue, type IntervalPreview, type QueueEntry, type ReviewRating } from '@/domain';

import { emptyRatingCounts, localDay, minutesFromMs, totalRatings, type RatingCounts } from './helpers';
import { flashcardStrings as t } from './strings';
import { useFlashcardService } from './useFlashcardService';

export type ReviewPhase = 'loading' | 'reviewing' | 'finished' | 'error';

/** Longest time of one card counted as study time (idle cards do not inflate the log). */
const MAX_CARD_MS = 5 * 60_000;

export interface UseReviewSessionOptions {
  readonly deckId?: string;
  readonly now?: () => number;
}

/**
 * FSRS review session: queue → reveal → rate (Again/Hard/Good/Easy with interval previews) → next.
 * Undo reverts the last rating. Logs one `review` activity entry when the session ends or is left.
 */
export function useReviewSession({ deckId, now = Date.now }: UseReviewSessionOptions = {}) {
  const service = useFlashcardService();
  const { repos, notifyDataChanged } = useAppServices();
  const [phase, setPhase] = useState<ReviewPhase>('loading');
  const [error, setError] = useState<string | null>(null);
  const [queue, setQueue] = useState<readonly QueueEntry[]>([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [preview, setPreview] = useState<{ id: string; intervals: readonly IntervalPreview[] } | null>(null);
  const [studyMinutes, setStudyMinutes] = useState(0);
  const [counts, setCounts] = useState<RatingCounts>(emptyRatingCounts);
  const [busy, setBusy] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [nextLearningDueAt, setNextLearningDueAt] = useState<DueQueue['nextLearningDueAt']>(null);
  const writing = useRef(false);
  const pendingWrite = useRef<Promise<void> | null>(null);

  const history = useRef<ReviewHistoryEntry[]>([]);
  const studyMs = useRef(0);
  const shownAt = useRef(now());

  const current = phase === 'reviewing' ? (queue[index] ?? null) : null;

  const loadQueue = useCallback(async () => (await service.getDueQueue({ deckId })), [service, deckId]);

  useEffect(() => {
    let cancelled = false;
    loadQueue().then(
      (q) => {
        if (cancelled) return;
        setQueue(q.entries);
        setNextLearningDueAt(q.nextLearningDueAt);
        setIndex(0);
        shownAt.current = now();
        setPhase(q.entries.length > 0 ? 'reviewing' : 'finished');
      },
      (e: unknown) => {
        if (cancelled) return;
        setError(errorMessage(e));
        setPhase('error');
      },
    );
    return () => {
      cancelled = true;
    };
  }, [loadQueue, now, loadAttempt]);

  const currentItemId = current?.item.id;
  useEffect(() => {
    shownAt.current = now();
    if (!currentItemId) return;
    let cancelled = false;
    service.previewIntervals(currentItemId).then(
      (p) => {
        if (!cancelled) setPreview({ id: currentItemId, intervals: p });
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, [currentItemId, service, now]);

  const reveal = useCallback(() => setRevealed(true), []);

  const rate = useCallback(
    async (rating: ReviewRating) => {
      if (!current || !revealed || writing.current) return;
      writing.current = true;
      setRevealed(false);
      setBusy(true);
      setError(null);
      try {
        const durationMs = Math.max(0, now() - shownAt.current);
        const { log } = await service.review(current.item.id, rating, { durationMs });
        history.current.push({ logId: log.id, itemId: current.item.id, rating, durationMs: Math.min(durationMs, MAX_CARD_MS) });
        studyMs.current += Math.min(durationMs, MAX_CARD_MS);
        setStudyMinutes(minutesFromMs(studyMs.current));
        setCounts((c) => ({ ...c, [rating]: c[rating] + 1 }));
        notifyDataChanged();
        if (index + 1 < queue.length) {
          setIndex(index + 1);
        } else {
          // Cards that came due while reviewing (learning steps) continue the session.
          setQueue([]);
          setIndex(0);
          setPhase('loading');
          const next = await loadQueue();
          setNextLearningDueAt(next.nextLearningDueAt);
          if (next.entries.length > 0) {
            setQueue(next.entries);
            setPhase('reviewing');
          } else {
            setPhase('finished');
          }
        }
      } catch (e) {
        setError(errorMessage(e));
        setPhase('error');
      } finally {
        writing.current = false;
        setBusy(false);
      }
    },
    [current, revealed, service, index, queue.length, loadQueue, notifyDataChanged, now],
  );

  const undo = useCallback(async () => {
    const last = history.current.at(-1);
    if (writing.current || !last) return;
    writing.current = true;
    setBusy(true);
    setError(null);
    try {
      const recent = await repos.reviews.listLogs({ reviewItemId: last.itemId });
      if (recent.at(-1)?.id !== last.logId) throw new Error(t.undoConflict);
      const item = await repos.reviews.revertReview(last.logId);
      history.current.pop();
      studyMs.current = Math.max(0, studyMs.current - last.durationMs);
      setStudyMinutes(history.current.length > 0 ? minutesFromMs(studyMs.current) : 0);
      setPreview(null);
      setCounts((c) => ({ ...c, [last.rating]: Math.max(0, c[last.rating] - 1) }));
      notifyDataChanged();
      setQueue([]);
      setPhase('loading');
      const fresh = await loadQueue();
      const restored = fresh.entries.find((e) => e.item.id === item.id);
      setQueue(restored ? [restored, ...fresh.entries.filter((e) => e.item.id !== item.id)] : fresh.entries);
      setNextLearningDueAt(fresh.nextLearningDueAt);
      setRevealed(false);
      setIndex(0);
      shownAt.current = now();
      setPhase(fresh.entries.length > 0 ? 'reviewing' : 'finished');
    } catch (e) {
      setError(errorMessage(e));
      setPhase('error');
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }, [repos, loadQueue, notifyDataChanged, now]);

  /** Writes the final study time when leaving the screen. */
  const logActivity = useCallback(async () => {
    if (history.current.length === 0) return;
    try {
      await repos.activity.log({ type: 'review', refId: null, minutes: minutesFromMs(studyMs.current), day: localDay(new Date(now())) });
      notifyDataChanged();
    } catch {
      // Review grades remain persisted even if the activity summary cannot be written.
    }
  }, [repos, notifyDataChanged, now]);

  const logRef = useRef(logActivity);
  useEffect(() => {
    logRef.current = logActivity;
  }, [logActivity]);
  useEffect(() => () => {
    const pending = pendingWrite.current;
    if (pending) void pending.finally(() => logRef.current());
    else void logRef.current();
  }, []);

  const done = totalRatings(counts);

  return {
    phase,
    error,
    current,
    revealed,
    reveal,
    previews: preview && preview.id === currentItemId ? preview.intervals : [],
    rate: (rating: ReviewRating) => {
      if (!writing.current) pendingWrite.current = rate(rating);
    },
    undo: () => {
      if (!writing.current) pendingWrite.current = undo();
    },
    canUndo: done > 0 && !busy,
    busy,
    counts,
    position: { done, total: done + Math.max(queue.length - index, 0) },
    studyMinutes,
    nextLearningDueAt,
    finish: () => {
      if (!writing.current) setPhase('finished');
    },
    reload: () => {
      setPhase('loading');
      setError(null);
      setLoadAttempt((attempt) => attempt + 1);
    },
  };
}

interface ReviewHistoryEntry {
  readonly rating: ReviewRating;
  readonly logId: string;
  readonly itemId: string;
  readonly durationMs: number;
}
