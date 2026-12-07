import type { Deck } from '@/domain';

import { localDay, minutesFromMs, orderDecks, parseIntegerInput, parseRetentionPercent, parseTags, retainedPercent } from './helpers';

const deck = (id: string, name: string, parentId: string | null = null): Deck => ({ id, name, parentId, createdAt: '2026-01-01T00:00:00.000Z' });

describe('flashcard helpers', () => {
  it('formats the local day', () => {
    expect(localDay(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });

  it('parses tags', () => {
    expect(parseTags('#angielski, Czasowniki ,angielski;\n fraza  kluczowa')).toEqual(['angielski', 'Czasowniki', 'fraza-kluczowa']);
    expect(parseTags('  ')).toEqual([]);
  });

  it('parses numbers strictly', () => {
    expect(parseIntegerInput(' 20 ')).toBe(20);
    expect(parseIntegerInput('2x')).toBeNull();
    expect(parseIntegerInput('-1')).toBeNull();
    expect(parseRetentionPercent('90')).toBe(0.9);
    expect(parseRetentionPercent('92,5')).toBe(0.925);
    expect(parseRetentionPercent('abc')).toBeNull();
    expect(parseRetentionPercent('')).toBeNull();
  });

  it('rounds minutes up to at least one', () => {
    expect(minutesFromMs(5_000)).toBe(1);
    expect(minutesFromMs(5 * 60_000)).toBe(5);
  });

  it('orders decks as a tree', () => {
    const rows = orderDecks([deck('c', 'Czasy', 'a'), deck('b', 'Biologia'), deck('a', 'Angielski')]);
    expect(rows.map((r) => [r.deck.id, r.depth])).toEqual([
      ['a', 0],
      ['c', 1],
      ['b', 0],
    ]);
    expect(rows[1]?.path).toBe('Angielski::Czasy');
  });

  it('computes retained share', () => {
    expect(retainedPercent({ again: 1, hard: 1, good: 1, easy: 1 })).toBe(75);
    expect(retainedPercent({ again: 0, hard: 0, good: 0, easy: 0 })).toBeNull();
  });
});
