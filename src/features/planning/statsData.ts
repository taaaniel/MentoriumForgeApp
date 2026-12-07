import { useServiceQuery, type AppServices } from '@/app-services';
import { toLocalDay } from '@/domain';
import { addDays, computeStreak } from '@/features/dashboard/dashboardModel';

import { averageScore, minutesPerDay, type DayMinutes } from './stats';

const LOOKBACK_DAYS = 366;

export interface StatsData {
  readonly last30: readonly DayMinutes[];
  readonly streakDays: number;
  readonly sessions: number;
  readonly averageScore: number | null;
  readonly reviews: number;
  readonly hasAnyData: boolean;
}

export async function loadStats(services: Pick<AppServices, 'repos'>, now: Date): Promise<StatsData> {
  const { repos } = services;
  const today = toLocalDay(now);
  const [entries, conversations, feedback, logs] = await Promise.all([
    repos.activity.listBetween(addDays(today, -(LOOKBACK_DAYS - 1)), today),
    repos.conversations.list(),
    repos.feedback.listRecent({ limit: 1000 }),
    repos.reviews.listLogs(),
  ]);
  const sessions = conversations.filter((c) => c.status !== 'active').length;
  return {
    last30: minutesPerDay(entries, today, 30),
    streakDays: computeStreak(entries.map((e) => e.day), today),
    sessions,
    averageScore: averageScore(feedback),
    reviews: logs.length,
    hasAnyData: entries.length > 0 || sessions > 0 || logs.length > 0,
  };
}

export function useStats() {
  return useServiceQuery((s) => loadStats(s, new Date()));
}
