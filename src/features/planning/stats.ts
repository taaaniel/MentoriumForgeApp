import type { ActivityEntry, SessionFeedback } from '@/domain';
import { addDays } from '@/features/dashboard/dashboardModel';

export interface DayMinutes {
  readonly day: string;
  readonly minutes: number;
}

/** One row per day for the last `days` days ending today (oldest first), zero-filled. */
export function minutesPerDay(entries: readonly ActivityEntry[], today: string, days: number): DayMinutes[] {
  const totals = new Map<string, number>();
  for (const e of entries) totals.set(e.day, (totals.get(e.day) ?? 0) + Math.max(0, e.minutes));
  return Array.from({ length: days }, (_, i) => {
    const day = addDays(today, -(days - 1 - i));
    return { day, minutes: totals.get(day) ?? 0 };
  });
}

/** Rounded mean of overall scores (edited analysis wins); null when there is no feedback. */
export function averageScore(feedback: readonly Pick<SessionFeedback, 'original' | 'edited'>[]): number | null {
  if (feedback.length === 0) return null;
  const sum = feedback.reduce((s, f) => s + (f.edited ?? f.original).scores.overall, 0);
  return Math.round(sum / feedback.length);
}

/** Bar width 0..1 relative to the busiest day. */
export function barRatio(minutes: number, max: number): number {
  return max <= 0 ? 0 : Math.min(1, minutes / max);
}
