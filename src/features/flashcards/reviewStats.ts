import type { ReviewRating } from '@/domain';

export type RatingCounts = Readonly<Record<ReviewRating, number>>;

export const emptyRatingCounts: RatingCounts = { again: 0, hard: 0, good: 0, easy: 0 };

export function addRating(counts: RatingCounts, rating: ReviewRating, delta = 1): RatingCounts {
  return { ...counts, [rating]: Math.max(0, counts[rating] + delta) };
}

export function totalRated(counts: RatingCounts): number {
  return counts.again + counts.hard + counts.good + counts.easy;
}

/** Share (0–100) of answers other than "again"; null without answers. */
export function retentionPercent(counts: RatingCounts): number | null {
  const total = totalRated(counts);
  return total === 0 ? null : Math.round(((total - counts.again) / total) * 100);
}

/** Whole minutes, at least 1 when anything was reviewed. */
export function sessionMinutes(durationMs: number, reviewed: number): number {
  if (reviewed <= 0) return 0;
  return Math.max(1, Math.round(durationMs / 60_000));
}

/** Local calendar day 'YYYY-MM-DD' (matches ActivityEntry.day). */
export function localDayKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Comma-separated tags → trimmed unique list. */
export function parseTags(text: string): string[] {
  return [...new Set(text.split(',').map((t) => t.trim()).filter(Boolean))];
}
