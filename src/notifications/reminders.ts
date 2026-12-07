import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import type { Habit } from '@/domain';

import { planReminders, type PlannedReminder } from './reminderPlan';
import type { QuietHours } from './quietHours';

/**
 * Local daily reminders (expo-notifications). Local notifications work in Expo Go
 * on SDK 58 (remote push does not, and is not used). The Android channel is created
 * lazily before the first schedule.
 */
export const REMINDER_CHANNEL_ID = 'habit-reminders';
export const REMINDER_DATA_KIND = 'habit-reminder';

export interface ReminderNotificationData extends Record<string, unknown> {
  readonly kind: typeof REMINDER_DATA_KIND;
  readonly habitId: string;
  readonly agentId: string | null;
  readonly habitKind: Habit['kind'];
}

export type ReminderPermission = 'granted' | 'denied' | 'undetermined';

export async function getReminderPermission(): Promise<ReminderPermission> {
  const p = await Notifications.getPermissionsAsync();
  if (p.granted) return 'granted';
  return p.canAskAgain ? 'undetermined' : 'denied';
}

/** Asks only when needed; call when the user enables a reminder, never at startup. */
export async function requestReminderPermission(): Promise<ReminderPermission> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return 'granted';
  if (!current.canAskAgain) return 'denied';
  const next = await Notifications.requestPermissionsAsync();
  return next.granted ? 'granted' : next.canAskAgain ? 'undetermined' : 'denied';
}

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: 'Przypomnienia o nauce',
    importance: AndroidImportance.DEFAULT,
  });
}

function isOurs(data: unknown): boolean {
  return typeof data === 'object' && data !== null && (data as { kind?: unknown }).kind === REMINDER_DATA_KIND;
}

export async function cancelAllHabitReminders(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => isOurs(n.content.data))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

async function schedule(reminder: PlannedReminder): Promise<void> {
  const data: ReminderNotificationData = {
    kind: REMINDER_DATA_KIND,
    habitId: reminder.habitId,
    agentId: reminder.agentId,
    habitKind: reminder.kind,
  };
  await Notifications.scheduleNotificationAsync({
    content: { title: reminder.title, body: 'Czas na dzisiejszą naukę.', data },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: reminder.hour,
      minute: reminder.minute,
      channelId: REMINDER_CHANNEL_ID,
    },
  });
}

/**
 * Idempotent: cancels every app habit reminder and schedules the current plan.
 * Without permission nothing is scheduled (and nothing is requested here).
 * Returns the number of scheduled reminders.
 */
export async function syncHabitReminders(habits: readonly Habit[], quiet: QuietHours): Promise<number> {
  await cancelAllHabitReminders();
  const plan = planReminders(habits, quiet);
  if (plan.length === 0) return 0;
  if ((await getReminderPermission()) !== 'granted') return 0;
  await ensureChannel();
  for (const r of plan) await schedule(r);
  return plan.length;
}
