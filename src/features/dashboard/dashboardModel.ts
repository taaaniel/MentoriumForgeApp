import type { ActivityEntry, Conversation, Habit, Id } from '@/domain';

/**
 * Pure dashboard calculations (unit-tested). Days are local 'YYYY-MM-DD'
 * strings as stored in the activity log.
 */

/** Shifts a 'YYYY-MM-DD' day by `delta` calendar days (DST-safe: noon UTC arithmetic). */
export function addDays(day: string, delta: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, 12));
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

/**
 * Consecutive days with any activity, ending today — or yesterday when today
 * has nothing yet (the streak is still alive until the day ends).
 */
export function computeStreak(activeDays: Iterable<string>, today: string): number {
  const days = new Set(activeDays);
  let cursor = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function minutesOnDay(entries: readonly ActivityEntry[], day: string): number {
  return entries.filter((e) => e.day === day).reduce((sum, e) => sum + Math.max(0, e.minutes), 0);
}

/** Minutes in the window [today - (days-1), today]. */
export function minutesInLastDays(entries: readonly ActivityEntry[], today: string, days: number): number {
  const from = addDays(today, -(days - 1));
  return entries.filter((e) => e.day >= from && e.day <= today).reduce((sum, e) => sum + Math.max(0, e.minutes), 0);
}

/**
 * A habit is done today when today's log has: a 'habit' entry for it, a
 * conversation with the habit's agent (conversation habits), or a review entry
 * (flashcard habits).
 */
export function isHabitDoneToday(
  habit: Habit,
  todayEntries: readonly ActivityEntry[],
  conversationAgent: ReadonlyMap<Id, Id>,
): boolean {
  return todayEntries.some((e) => {
    if (e.type === 'habit') return e.refId === habit.id;
    if (habit.kind === 'flashcards') return e.type === 'review';
    if (e.type === 'conversation' && habit.agentId && e.refId) {
      return conversationAgent.get(e.refId) === habit.agentId;
    }
    return false;
  });
}

export function progressPercent(done: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((Math.min(done, total) / total) * 100);
}

const WEEKDAYS = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
const MONTHS_GENITIVE = [
  'stycznia',
  'lutego',
  'marca',
  'kwietnia',
  'maja',
  'czerwca',
  'lipca',
  'sierpnia',
  'września',
  'października',
  'listopada',
  'grudnia',
];

/** "środa, 14 stycznia" (no Intl dependency — Hermes locale data varies). */
export function formatPolishDate(date: Date): string {
  return `${WEEKDAYS[date.getDay()]}, ${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]}`;
}

/** Polish plural for "dzień": 1 dzień, 2 dni, 5 dni. */
export function formatDays(n: number): string {
  return n === 1 ? '1 dzień' : `${n} dni`;
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS_GENITIVE[d.getMonth()]}`;
}

/** Most recent first; ties keep input order. */
export function recentConversations(conversations: readonly Conversation[], limit: number): Conversation[] {
  return [...conversations].sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, limit);
}
