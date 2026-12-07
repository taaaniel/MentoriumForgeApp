import type { ActivityEntry, Goal, Habit } from '@/domain';
import { createInMemoryRepositories } from '@/domain/testing';

import { activeDaySet, buildMonthGrid, dayLabel, entriesOnDay, monthBounds, monthLabel, shiftMonth } from './calendar';
import { daysUntilDue, groupGoals, isValidDay, validateGoal } from './goals';
import { habitStreak, normalizeTime, validateHabit } from './habits';
import { loadHabits, markHabitDone } from './habitsData';
import { averageScore, barRatio, minutesPerDay } from './stats';
import { loadStats } from './statsData';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const habit: Habit = {
  id: 'h1',
  title: 'English',
  agentId: 'a1',
  kind: 'conversation',
  targetMinutes: 20,
  isActive: true,
  reminderTime: '18:00',
  createdAt: '2026-01-01T00:00:00.000Z',
};
const entry = (day: string, over: Partial<ActivityEntry> = {}): ActivityEntry => ({
  id: `e-${day}-${over.type ?? 'habit'}`,
  type: 'habit',
  refId: 'h1',
  minutes: 10,
  day,
  createdAt: `${day}T10:00:00.000Z`,
  ...over,
});

describe('habit streak', () => {
  it('counts consecutive done days, alive until end of today', () => {
    const entries = [entry('2026-01-12'), entry('2026-01-13'), entry('2026-01-10')];
    expect(habitStreak(habit, entries, new Map(), '2026-01-14')).toBe(2);
    expect(habitStreak(habit, [...entries, entry('2026-01-14')], new Map(), '2026-01-14')).toBe(3);
  });
  it('counts agent conversations and ignores other habits', () => {
    const conv = entry('2026-01-14', { type: 'conversation', refId: 'c1' });
    const other = entry('2026-01-14', { refId: 'other' });
    expect(habitStreak(habit, [conv], new Map([['c1', 'a1']]), '2026-01-14')).toBe(1);
    expect(habitStreak(habit, [other], new Map(), '2026-01-14')).toBe(0);
  });
});

describe('habit form', () => {
  const msg = { title: 't', minutes: 'm', time: 'x', agent: 'a' };
  it('normalizes times', () => {
    expect(normalizeTime('7:05')).toBe('07:05');
    expect(normalizeTime('18.30')).toBe('18:30');
    expect(normalizeTime('25:00')).toBeNull();
  });
  it('validates and builds a habit', () => {
    const ok = validateHabit(
      { title: ' Rozmowa ', kind: 'conversation', agentId: 'a1', targetMinutes: '15', reminderTime: '8:00', isActive: true },
      msg,
    );
    expect(ok.value).toMatchObject({ title: 'Rozmowa', targetMinutes: 15, reminderTime: '08:00', agentId: 'a1' });
    const bad = validateHabit(
      { title: '', kind: 'conversation', agentId: null, targetMinutes: '0', reminderTime: 'zz', isActive: true },
      msg,
    );
    expect(bad.value).toBeNull();
    expect(Object.keys(bad.errors).sort()).toEqual(['agentId', 'reminderTime', 'targetMinutes', 'title']);
  });
});

describe('calendar grid', () => {
  it('lays January 2026 out Monday-first (1st is Thursday)', () => {
    const weeks = buildMonthGrid({ year: 2026, month: 0 });
    expect(weeks).toHaveLength(5);
    expect(weeks[0].slice(0, 4)).toEqual([null, null, null, '2026-01-01']);
    expect(weeks[4][5]).toBe('2026-01-31');
    expect(weeks[4][6]).toBeNull();
    expect(weeks.every((w) => w.length === 7)).toBe(true);
  });
  it('shifts months across years and labels in Polish', () => {
    expect(shiftMonth({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 });
    expect(shiftMonth({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 });
    expect(monthLabel({ year: 2026, month: 0 })).toBe('Styczeń 2026');
    expect(dayLabel('2026-01-14')).toBe('14 stycznia');
    expect(monthBounds({ year: 2026, month: 1 })).toEqual({ from: '2026-02-01', to: '2026-02-28' });
  });
  it('marks and filters activity days', () => {
    const entries = [entry('2026-01-05'), entry('2026-01-05', { type: 'review', refId: null }), entry('2026-01-07')];
    expect([...activeDaySet(entries)].sort()).toEqual(['2026-01-05', '2026-01-07']);
    expect(entriesOnDay(entries, '2026-01-05')).toHaveLength(2);
  });
});

describe('goals helpers', () => {
  const goal = (id: string, over: Partial<Goal>): Goal => ({
    id,
    title: id,
    description: '',
    horizon: 'short',
    status: 'active',
    source: 'user',
    agentId: null,
    dueDate: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...over,
  });
  it('validates dates and goals', () => {
    expect(isValidDay('2026-02-29')).toBe(false);
    expect(isValidDay('2026-02-28')).toBe(true);
    const m = { title: 't', dueDate: 'd' };
    expect(validateGoal({ title: '', description: '', horizon: 'short', dueDate: '' }, m).errors.title).toBe('t');
    expect(validateGoal({ title: 'A', description: '', horizon: 'long', dueDate: '2026-13-01' }, m).errors.dueDate).toBe('d');
    expect(validateGoal({ title: ' A ', description: ' d ', horizon: 'long', dueDate: '2026-06-30' }, m).value).toMatchObject({
      title: 'A',
      description: 'd',
      dueDate: '2026-06-30T12:00:00.000Z',
    });
  });
  it('groups by status, short horizon and due date first', () => {
    const groups = groupGoals([
      goal('long', { horizon: 'long' }),
      goal('late', { dueDate: '2026-09-01T12:00:00.000Z' }),
      goal('soon', { dueDate: '2026-03-01T12:00:00.000Z' }),
      goal('p', { status: 'proposed' }),
      goal('d', { status: 'done' }),
    ]);
    expect(groups.active.map((g) => g.id)).toEqual(['soon', 'late', 'long']);
    expect(groups.proposed).toHaveLength(1);
    expect(groups.done).toHaveLength(1);
    expect(daysUntilDue({ dueDate: '2026-03-01T12:00:00.000Z' }, '2026-02-27')).toBe(2);
    expect(daysUntilDue({ dueDate: null }, '2026-02-27')).toBeNull();
  });
});

describe('stats helpers', () => {
  it('zero-fills minutes per day, oldest first', () => {
    const rows = minutesPerDay([entry('2026-01-14', { minutes: 5 }), entry('2026-01-14', { minutes: 7 })], '2026-01-14', 3);
    expect(rows).toEqual([
      { day: '2026-01-12', minutes: 0 },
      { day: '2026-01-13', minutes: 0 },
      { day: '2026-01-14', minutes: 12 },
    ]);
    expect(barRatio(6, 12)).toBe(0.5);
    expect(barRatio(1, 0)).toBe(0);
  });
  it('averages scores preferring edited analyses', () => {
    const analysis = (overall: number) =>
      ({ scores: { overall, details: {} } }) as unknown as import('@/domain').SessionAnalysis;
    expect(averageScore([])).toBeNull();
    expect(averageScore([{ original: analysis(60), edited: null }, { original: analysis(10), edited: analysis(90) }])).toBe(75);
  });
});

describe('data loaders (in-memory repos)', () => {
  const now = new Date(2026, 0, 14, 9, 0);
  it('loads habits with streak and marks done once per day', async () => {
    const repos = createInMemoryRepositories();
    const created = await repos.habits.create({
      title: 'Fiszki',
      agentId: null,
      kind: 'flashcards',
      targetMinutes: 10,
      isActive: true,
      reminderTime: null,
    });
    expect((await loadHabits({ repos }, now)).rows[0]).toMatchObject({ doneToday: false, streak: 0 });
    expect(await markHabitDone({ repos }, created, now)).not.toBeNull();
    expect(await markHabitDone({ repos }, created, now)).toBeNull();
    const row = (await loadHabits({ repos }, now)).rows[0];
    expect(row).toMatchObject({ doneToday: true, streak: 1 });
  });
  it('shows empty stats for a fresh install', async () => {
    const repos = createInMemoryRepositories();
    const stats = await loadStats({ repos }, now);
    expect(stats).toMatchObject({ streakDays: 0, sessions: 0, averageScore: null, reviews: 0, hasAnyData: false });
    expect(stats.last30).toHaveLength(30);
  });
});
