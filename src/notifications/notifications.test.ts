import type { Habit } from '@/domain';

import { isInQuietHours, parseQuietHours, type QuietHours } from './quietHours';
import { planReminders, remindersSuppressedByQuietHours } from './reminderPlan';
import { reminderTarget } from './routing';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
  AndroidImportance: { DEFAULT: 5 },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
}));

// eslint-disable-next-line import/first
import * as Notifications from 'expo-notifications';
// eslint-disable-next-line import/first
import { requestReminderPermission, syncHabitReminders } from './reminders';

const mocked = jest.mocked(Notifications);
const quietNight: QuietHours = { enabled: true, start: '22:00', end: '07:00' };
const off: QuietHours = { enabled: false, start: '22:00', end: '07:00' };

const habit = (id: string, over: Partial<Habit> = {}): Habit => ({
  id,
  title: `Nawyk ${id}`,
  agentId: 'a1',
  kind: 'conversation',
  targetMinutes: 20,
  isActive: true,
  reminderTime: '18:00',
  createdAt: '2026-01-01T00:00:00.000Z',
  ...over,
});

describe('quiet hours', () => {
  it('handles ranges that wrap midnight', () => {
    expect(isInQuietHours('23:30', quietNight)).toBe(true);
    expect(isInQuietHours('06:59', quietNight)).toBe(true);
    expect(isInQuietHours('07:00', quietNight)).toBe(false);
    expect(isInQuietHours('18:00', quietNight)).toBe(false);
    expect(isInQuietHours('23:30', off)).toBe(false);
  });
  it('handles same-day ranges', () => {
    const lunch: QuietHours = { enabled: true, start: '12:00', end: '13:00' };
    expect(isInQuietHours('12:30', lunch)).toBe(true);
    expect(isInQuietHours('13:00', lunch)).toBe(false);
  });
  it('parses stored JSON defensively', () => {
    expect(parseQuietHours(JSON.stringify(quietNight))).toEqual(quietNight);
    expect(parseQuietHours('garbage').enabled).toBe(false);
    expect(parseQuietHours(JSON.stringify({ enabled: true, start: '99:00', end: '07:00' })).enabled).toBe(false);
  });
});

describe('planReminders', () => {
  it('plans only active habits with a reminder outside quiet hours', () => {
    const habits = [
      habit('a'),
      habit('inactive', { isActive: false }),
      habit('none', { reminderTime: null }),
      habit('night', { reminderTime: '23:00' }),
    ];
    expect(planReminders(habits, quietNight).map((r) => [r.habitId, r.hour, r.minute])).toEqual([['a', 18, 0]]);
    expect(planReminders(habits, off).map((r) => r.habitId)).toEqual(['a', 'night']);
    expect(remindersSuppressedByQuietHours(habits, quietNight)).toEqual(['night']);
  });
});

describe('syncHabitReminders', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mocked.getAllScheduledNotificationsAsync.mockResolvedValue([
      { identifier: 'old', content: { data: { kind: 'habit-reminder' } } },
      { identifier: 'foreign', content: { data: { kind: 'other' } } },
    ] as never);
  });

  it('cancels own reminders and schedules a DAILY trigger per planned habit', async () => {
    mocked.getPermissionsAsync.mockResolvedValue({ granted: true, canAskAgain: true } as never);
    const count = await syncHabitReminders([habit('a', { reminderTime: '07:05' })], off);
    expect(count).toBe(1);
    expect(mocked.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(1);
    expect(mocked.cancelScheduledNotificationAsync).toHaveBeenCalledWith('old');
    const call = mocked.scheduleNotificationAsync.mock.calls[0][0];
    expect(call.trigger).toMatchObject({ type: 'daily', hour: 7, minute: 5 });
    expect(call.content.data).toMatchObject({ kind: 'habit-reminder', habitId: 'a', agentId: 'a1' });
  });

  it('schedules nothing and never asks without permission', async () => {
    mocked.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: true } as never);
    expect(await syncHabitReminders([habit('a')], off)).toBe(0);
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(mocked.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('requests permission only when asked and possible', async () => {
    mocked.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: true } as never);
    mocked.requestPermissionsAsync.mockResolvedValue({ granted: true, canAskAgain: true } as never);
    expect(await requestReminderPermission()).toBe('granted');
    mocked.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: false } as never);
    expect(await requestReminderPermission()).toBe('denied');
  });
});

describe('reminderTarget', () => {
  it('routes agent habits to the conversation start and others to Nauka', () => {
    expect(reminderTarget({ kind: 'habit-reminder', agentId: 'a1' })).toEqual({
      pathname: '/conversation/start',
      params: { agentId: 'a1' },
    });
    expect(reminderTarget({ kind: 'habit-reminder', agentId: null })).toBe('/learn');
    expect(reminderTarget({ kind: 'x' })).toBeNull();
    expect(reminderTarget(undefined)).toBeNull();
  });
});
