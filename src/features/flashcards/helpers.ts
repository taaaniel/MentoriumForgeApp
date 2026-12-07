import { deckPath, type Deck, type ReviewRating } from '@/domain';

/** Local calendar day 'YYYY-MM-DD' (matches ActivityEntry.day). */
export function localDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Tags separated by commas / newlines; trimmed, deduplicated (case-insensitive), '#' stripped. */
export function parseTags(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text.split(/[,\n;]/)) {
    const tag = raw.trim().replace(/^#/, '').replace(/\s+/g, '-');
    const key = tag.toLowerCase();
    if (tag && !seen.has(key)) {
      seen.add(key);
      out.push(tag);
    }
  }
  return out;
}

export const tagsToText = (tags: readonly string[]): string => tags.join(', ');

/** Whole minutes of study (at least 1 when anything was reviewed). */
export function minutesFromMs(ms: number): number {
  return Math.max(1, Math.round(ms / 60_000));
}

/** Strict integer from user input; null when invalid. */
export function parseIntegerInput(text: string): number | null {
  const trimmed = text.trim();
  return /^\d+$/.test(trimmed) ? Number(trimmed) : null;
}

/** '90' or '90,5' (percent) → 0.9 / 0.905; null when not a number. */
export function parseRetentionPercent(text: string): number | null {
  const value = Number(text.trim().replace(',', '.'));
  return text.trim() !== '' && Number.isFinite(value) ? Math.round(value * 10) / 1000 : null;
}

export const retentionToPercentText = (retention: number): string => String(Math.round(retention * 1000) / 10);

export interface DeckRow {
  readonly deck: Deck;
  readonly depth: number;
  /** `Parent::Child` */
  readonly path: string;
}

/** Decks in tree order (parents first, siblings by name). Orphans are shown at the root. */
export function orderDecks(decks: readonly Deck[]): DeckRow[] {
  const ids = new Set(decks.map((d) => d.id));
  const children = new Map<string | null, Deck[]>();
  for (const deck of decks) {
    const key = deck.parentId && ids.has(deck.parentId) ? deck.parentId : null;
    children.set(key, [...(children.get(key) ?? []), deck]);
  }
  const rows: DeckRow[] = [];
  const walk = (parent: string | null, depth: number) => {
    const list = [...(children.get(parent) ?? [])].sort((a, b) => a.name.localeCompare(b.name, 'pl'));
    for (const deck of list) {
      rows.push({ deck, depth, path: deckPath(deck.id, decks) });
      walk(deck.id, depth + 1);
    }
  };
  walk(null, 0);
  return rows;
}

export type RatingCounts = Readonly<Record<ReviewRating, number>>;
export const emptyRatingCounts: RatingCounts = { again: 0, hard: 0, good: 0, easy: 0 };

export function totalRatings(counts: RatingCounts): number {
  return counts.again + counts.hard + counts.good + counts.easy;
}

/** Share (0–100) of answers other than "again"; null without answers. */
export function retainedPercent(counts: RatingCounts): number | null {
  const total = totalRatings(counts);
  return total === 0 ? null : Math.round(((total - counts.again) / total) * 100);
}
