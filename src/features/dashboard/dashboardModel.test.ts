import type { ActivityEntry, Habit } from '@/domain';

import {
  addDays,
  computeStreak,
  formatDays,
  formatPolishDate,
  isHabitDoneToday,
  minutesInLastDays,
  minutesOnDay,
  progressPercent,
} from './dashboardModel';

const entry = (day: string, minutes: number, type: ActivityEntry['type'] = 'conversation', refId: string | null = null): ActivityEntry => ({
  id: `${day}-${minutes}-${type}`,
  type,
  refId,
  minutes,
  day,
  createdAt: `${day}T10:00:00.000Z`,
});

const habit = (patch: Partial<Habit>): Habit => ({
  id: 'h1',
  title: 'Codzienna rozmowa',
  agentId: 'agent-en',
  kind: 'conversation',
  targetMinutes: 15,
  isActive: true,
  reminderTime: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  ...patch,
});

describe('addDays', () => {
  it('crosses month and year boundaries', () => {
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30'); // EU DST change day
  });
});

describe('computeStreak', () => {
  it('is 0 without activity', () => {
    expect(computeStreak([], '2026-01-14')).toBe(0);
  });
  it('counts consecutive days ending today', () => {
    expect(computeStreak(['2026-01-12', '2026-01-13', '2026-01-14'], '2026-01-14')).toBe(3);
  });
  it('keeps the streak alive when only today is missing', () => {
    expect(computeStreak(['2026-01-12', '2026-01-13'], '2026-01-14')).toBe(2);
  });
  it('breaks on a gap and ignores duplicates', () => {
    expect(computeStreak(['2026-01-10', '2026-01-13', '2026-01-14', '2026-01-14'], '2026-01-14')).toBe(2);
  });
  it('is 0 when the last activity was two days ago', () => {
    expect(computeStreak(['2026-01-12'], '2026-01-14')).toBe(0);
  });
});

describe('minutes', () => {
  const entries = [entry('2026-01-14', 12), entry('2026-01-14', 8, 'review'), entry('2026-01-10', 30), entry('2026-01-07', 5)];
  it('sums today', () => expect(minutesOnDay(entries, '2026-01-14')).toBe(20));
  it('sums the last 7 days inclusive', () => expect(minutesInLastDays(entries, '2026-01-14', 7)).toBe(50));
  it('ignores negative minutes', () => expect(minutesOnDay([entry('2026-01-14', -3)], '2026-01-14')).toBe(0));
});

describe('isHabitDoneToday', () => {
  const convAgent = new Map([['c1', 'agent-en'], ['c2', 'agent-fe']]);
  it('matches a conversation with the habit agent', () => {
    expect(isHabitDoneToday(habit({}), [entry('2026-01-14', 10, 'conversation', 'c1')], convAgent)).toBe(true);
    expect(isHabitDoneToday(habit({}), [entry('2026-01-14', 10, 'conversation', 'c2')], convAgent)).toBe(false);
  });
  it('matches an explicit habit entry', () => {
    expect(isHabitDoneToday(habit({}), [entry('2026-01-14', 0, 'habit', 'h1')], convAgent)).toBe(true);
  });
  it('flashcard habits are done by a review', () => {
    const h = habit({ kind: 'flashcards', agentId: null });
    expect(isHabitDoneToday(h, [entry('2026-01-14', 5, 'review')], convAgent)).toBe(true);
    expect(isHabitDoneToday(h, [entry('2026-01-14', 5, 'conversation', 'c1')], convAgent)).toBe(false);
  });
});

describe('formatting', () => {
  it('progressPercent', () => {
    expect(progressPercent(2, 3)).toBe(67);
    expect(progressPercent(0, 0)).toBe(0);
    expect(progressPercent(5, 3)).toBe(100);
  });
  it('formatPolishDate', () => {
    expect(formatPolishDate(new Date(2026, 0, 14))).toBe('środa, 14 stycznia');
  });
  it('formatDays', () => {
    expect(formatDays(1)).toBe('1 dzień');
    expect(formatDays(12)).toBe('12 dni');
  });
});
