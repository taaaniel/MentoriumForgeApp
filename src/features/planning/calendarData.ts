import { useServiceQuery, type AppServices } from '@/app-services';
import type { ActivityEntry, Habit } from '@/domain';

import { monthBounds, type MonthRef } from './calendar';

export interface CalendarData {
  readonly entries: readonly ActivityEntry[];
  readonly habitTitles: ReadonlyMap<string, string>;
  readonly conversationTitles: ReadonlyMap<string, string>;
}

export async function loadCalendar(services: Pick<AppServices, 'repos'>, month: MonthRef): Promise<CalendarData> {
  const { from, to } = monthBounds(month);
  const [entries, habits, conversations] = await Promise.all([
    services.repos.activity.listBetween(from, to),
    services.repos.habits.list(),
    services.repos.conversations.list(),
  ]);
  return {
    entries,
    habitTitles: new Map(habits.map((h: Habit) => [h.id, h.title])),
    conversationTitles: new Map(conversations.map((c) => [c.id, c.title])),
  };
}

export function useCalendarData(month: MonthRef) {
  return useServiceQuery((s) => loadCalendar(s, month), [month.year, month.month]);
}
