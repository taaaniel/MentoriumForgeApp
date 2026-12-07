import type { Habit } from '@/domain';

import { isInQuietHours, timeToMinutes, type QuietHours } from './quietHours';

export interface PlannedReminder {
  readonly habitId: string;
  readonly agentId: string | null;
  readonly kind: Habit['kind'];
  readonly title: string;
  readonly hour: number;
  readonly minute: number;
}

/** Active habits with a valid reminderTime outside quiet hours → one daily reminder each. */
export function planReminders(habits: readonly Habit[], quiet: QuietHours): PlannedReminder[] {
  const out: PlannedReminder[] = [];
  for (const h of habits) {
    if (!h.isActive || !h.reminderTime) continue;
    const minutes = timeToMinutes(h.reminderTime);
    if (minutes === null || isInQuietHours(h.reminderTime, quiet)) continue;
    out.push({
      habitId: h.id,
      agentId: h.agentId,
      kind: h.kind,
      title: h.title,
      hour: Math.floor(minutes / 60),
      minute: minutes % 60,
    });
  }
  return out;
}

/** Habits whose reminder time is dropped because of quiet hours (for UI hints). */
export function remindersSuppressedByQuietHours(habits: readonly Habit[], quiet: QuietHours): string[] {
  return habits
    .filter((h) => h.isActive && h.reminderTime && isInQuietHours(h.reminderTime, quiet))
    .map((h) => h.id);
}
