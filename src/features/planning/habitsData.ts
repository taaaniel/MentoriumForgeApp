import { useAppServices, useServiceQuery, type AppServices } from '@/app-services';
import { toLocalDay, type ActivityEntry, type Agent, type Habit, type Id } from '@/domain';
import { addDays } from '@/features/dashboard/dashboardModel';
import { loadQuietHours } from '@/notifications/quietHours';
import {
  getReminderPermission,
  requestReminderPermission,
  syncHabitReminders,
  type ReminderPermission,
} from '@/notifications/reminders';

import { habitDoneDays, habitStreak } from './habits';

export const STREAK_LOOKBACK_DAYS = 366;

export interface HabitRow {
  readonly habit: Habit;
  readonly agentName: string | null;
  readonly doneToday: boolean;
  readonly streak: number;
}

export interface HabitsData {
  readonly rows: readonly HabitRow[];
  readonly agents: readonly Agent[];
}

export async function loadHabits(services: Pick<AppServices, 'repos'>, now: Date): Promise<HabitsData> {
  const { repos } = services;
  const today = toLocalDay(now);
  const [habits, agents, entries, conversations] = await Promise.all([
    repos.habits.list(),
    repos.agents.list(),
    repos.activity.listBetween(addDays(today, -(STREAK_LOOKBACK_DAYS - 1)), today),
    repos.conversations.list(),
  ]);
  const conversationAgent = new Map<Id, Id>(conversations.map((c) => [c.id, c.agentId]));
  const agentName = new Map(agents.map((a) => [a.id, a.name]));
  const rows = habits
    .map((habit) => ({
      habit,
      agentName: habit.agentId ? (agentName.get(habit.agentId) ?? null) : null,
      doneToday: habitDoneDays(habit, entries, conversationAgent).has(today),
      streak: habitStreak(habit, entries, conversationAgent, today),
    }))
    .sort((a, b) => Number(b.habit.isActive) - Number(a.habit.isActive) || a.habit.createdAt.localeCompare(b.habit.createdAt));
  return { rows, agents };
}

/** Logs a 'habit' activity for today unless already done today. */
export async function markHabitDone(services: Pick<AppServices, 'repos'>, habit: Habit, now: Date): Promise<ActivityEntry | null> {
  const day = toLocalDay(now);
  const existing = await services.repos.activity.listBetween(day, day);
  if (existing.some((e) => e.type === 'habit' && e.refId === habit.id)) return null;
  return services.repos.activity.log({ type: 'habit', refId: habit.id, minutes: habit.targetMinutes, day });
}

export type ReminderSyncResult = 'ok' | 'denied' | 'error';

/**
 * Re-plans all reminders from stored habits. `askPermission` only when the user just
 * enabled a reminder — never at startup. Notification failures never block saving.
 */
export async function resyncReminders(
  services: Pick<AppServices, 'repos'>,
  options: { askPermission: boolean },
): Promise<ReminderSyncResult> {
  try {
    const habits = await services.repos.habits.list();
    const wantsReminder = habits.some((h) => h.isActive && h.reminderTime);
    let permission: ReminderPermission = await getReminderPermission();
    if (options.askPermission && wantsReminder && permission !== 'granted') {
      permission = await requestReminderPermission();
    }
    await syncHabitReminders(habits, await loadQuietHours());
    return wantsReminder && permission !== 'granted' ? 'denied' : 'ok';
  } catch {
    return 'error';
  }
}

export function useHabitsData(): ReturnType<typeof useServiceQuery<HabitsData>> {
  return useServiceQuery((s) => loadHabits(s, new Date()));
}

export function usePlanningServices(): AppServices {
  return useAppServices();
}
