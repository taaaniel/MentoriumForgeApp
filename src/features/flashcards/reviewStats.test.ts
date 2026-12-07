import { addRating, emptyRatingCounts, localDayKey, parseTags, retentionPercent, sessionMinutes } from './reviewStats';

describe('reviewStats', () => {
  it('computes retention without counting "again"', () => {
    expect(retentionPercent(emptyRatingCounts)).toBeNull();
    let c = addRating(emptyRatingCounts, 'again');
    c = addRating(c, 'good');
    c = addRating(c, 'easy');
    c = addRating(c, 'hard');
    expect(retentionPercent(c)).toBe(75);
    expect(addRating(c, 'again', -1).again).toBe(0);
    expect(addRating(emptyRatingCounts, 'hard', -1).hard).toBe(0);
  });
  it('rounds session minutes up to 1 when reviewed', () => {
    expect(sessionMinutes(10_000, 3)).toBe(1);
    expect(sessionMinutes(10 * 60_000, 3)).toBe(10);
    expect(sessionMinutes(10_000, 0)).toBe(0);
  });
  it('formats local day and tags', () => {
    expect(localDayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(parseTags(' a, b ,a,,c')).toEqual(['a', 'b', 'c']);
  });
});
