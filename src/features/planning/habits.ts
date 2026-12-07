import type { ActivityEntry, Habit, Id } from '@/domain';
import { computeStreak } from '@/features/dashboard/dashboardModel';

/** Days on which the habit counts as done (habit entry, agent conversation or a review for flashcard habits). */
export function habitDoneDays(
  habit: Habit,
  entries: readonly ActivityEntry[],
  conversationAgent: ReadonlyMap<Id, Id>,
): Set<string> {
  const days = new Set<string>();
  for (const e of entries) {
    if (e.type === 'habit') {
      if (e.refId === habit.id) days.add(e.day);
    } else if (e.type === 'review') {
      if (habit.kind === 'flashcards') days.add(e.day);
    } else if (habit.kind === 'conversation' && habit.agentId && e.refId && conversationAgent.get(e.refId) === habit.agentId) {
      days.add(e.day);
    }
  }
  return days;
}

export function habitStreak(
  habit: Habit,
  entries: readonly ActivityEntry[],
  conversationAgent: ReadonlyMap<Id, Id>,
  today: string,
): number {
  return computeStreak(habitDoneDays(habit, entries, conversationAgent), today);
}

export interface HabitFormValues {
  readonly title: string;
  readonly kind: Habit['kind'];
  readonly agentId: Id | null;
  readonly targetMinutes: string;
  /** '' = no reminder. */
  readonly reminderTime: string;
  readonly isActive: boolean;
}

export type HabitFormErrors = Partial<Record<'title' | 'targetMinutes' | 'reminderTime' | 'agentId', string>>;

export const MAX_TARGET_MINUTES = 240;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Accepts '7:05', '07:05', '7.05' → '07:05'; returns null when invalid. */
export function normalizeTime(input: string): string | null {
  const m = /^(\d{1,2})[:.](\d{2})$/.exec(input.trim());
  if (!m) return null;
  const value = `${m[1].padStart(2, '0')}:${m[2]}`;
  return TIME_RE.test(value) ? value : null;
}

export function validateHabit(
  v: HabitFormValues,
  messages: { title: string; minutes: string; time: string; agent: string },
): { errors: HabitFormErrors; value: Omit<Habit, 'id' | 'createdAt'> | null } {
  const errors: HabitFormErrors = {};
  const title = v.title.trim();
  if (!title) errors.title = messages.title;
  const minutes = Number(v.targetMinutes);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > MAX_TARGET_MINUTES) errors.targetMinutes = messages.minutes;
  const reminder = v.reminderTime.trim() === '' ? null : normalizeTime(v.reminderTime);
  if (v.reminderTime.trim() !== '' && reminder === null) errors.reminderTime = messages.time;
  if (v.kind === 'conversation' && !v.agentId) errors.agentId = messages.agent;
  if (Object.keys(errors).length > 0) return { errors, value: null };
  return {
    errors,
    value: {
      title,
      kind: v.kind,
      agentId: v.kind === 'conversation' ? v.agentId : null,
      targetMinutes: minutes,
      isActive: v.isActive,
      reminderTime: reminder,
    },
  };
}
