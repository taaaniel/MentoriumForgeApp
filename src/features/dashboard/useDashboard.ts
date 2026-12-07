import { useServiceQuery, type AppServices } from '@/app-services';
import { toLocalDay, type Agent, type Conversation, type Goal, type Habit } from '@/domain';

import {
  addDays,
  computeStreak,
  formatPolishDate,
  isHabitDoneToday,
  minutesInLastDays,
  minutesOnDay,
  progressPercent,
  recentConversations,
} from './dashboardModel';

/** How far back the streak is computed (longer streaks show as ≥ this many days). */
export const STREAK_LOOKBACK_DAYS = 366;
const RECENT_LIMIT = 5;
const RECOMMENDATION_LIMIT = 3;
const GOAL_LIMIT = 3;
const QUICK_START_LIMIT = 3;

export interface DashboardPlanItem {
  readonly habit: Habit;
  readonly done: boolean;
}

export interface DashboardRecentItem {
  readonly conversation: Conversation;
  readonly agentName: string | null;
}

export interface DashboardData {
  readonly name: string;
  readonly dateLabel: string;
  readonly plan: readonly DashboardPlanItem[];
  readonly planDone: number;
  readonly planPercent: number;
  readonly streakDays: number;
  readonly minutesToday: number;
  readonly minutesWeek: number;
  readonly agents: readonly Agent[];
  readonly proposedFlashcards: number;
  readonly activeFlashcards: number;
  readonly goals: readonly Goal[];
  readonly recommendations: readonly string[];
  readonly nextLessonFocus: { readonly agentName: string; readonly focus: string } | null;
  readonly recent: readonly DashboardRecentItem[];
}

/** Loads and computes everything the Start tab shows. No fake data: empty → empty lists/zeros. */
export async function loadDashboard(services: Pick<AppServices, 'repos'>, now: Date): Promise<DashboardData> {
  const { repos } = services;
  const today = toLocalDay(now);
  const [profile, habits, agents, activity, flashcards, goals, feedback, conversations] = await Promise.all([
    repos.profile.get(),
    repos.habits.list(),
    repos.agents.list(),
    repos.activity.listBetween(addDays(today, -(STREAK_LOOKBACK_DAYS - 1)), today),
    repos.flashcards.list({ statuses: ['proposed', 'active'] }),
    repos.goals.list(),
    repos.feedback.listRecent({ limit: 1 }),
    repos.conversations.list({ limit: 50 }),
  ]);

  const conversationAgent = new Map(conversations.map((c) => [c.id, c.agentId]));
  const todayEntries = activity.filter((e) => e.day === today);
  const plan = habits
    .filter((h) => h.isActive)
    .map((habit) => ({ habit, done: isHabitDoneToday(habit, todayEntries, conversationAgent) }));
  const planDone = plan.filter((p) => p.done).length;

  const agentName = new Map(agents.map((a) => [a.id, a.name]));
  const latest = feedback[0];
  const analysis = latest ? (latest.edited ?? latest.original) : null;

  let nextLessonFocus: DashboardData['nextLessonFocus'] = null;
  for (const agent of agents) {
    const pending = await repos.lessonPlans.getPending(agent.id);
    if (pending && pending.focus.trim()) {
      nextLessonFocus = { agentName: agent.name, focus: pending.focus };
      break;
    }
  }

  return {
    name: profile?.displayName ?? '',
    dateLabel: formatPolishDate(now),
    plan,
    planDone,
    planPercent: progressPercent(planDone, plan.length),
    streakDays: computeStreak(
      activity.map((e) => e.day),
      today,
    ),
    minutesToday: minutesOnDay(activity, today),
    minutesWeek: minutesInLastDays(activity, today, 7),
    agents: agents.slice(0, QUICK_START_LIMIT),
    proposedFlashcards: flashcards.filter((f) => f.status === 'proposed').length,
    activeFlashcards: flashcards.filter((f) => f.status === 'active').length,
    goals: goals.filter((g) => g.status === 'active').slice(0, GOAL_LIMIT),
    recommendations: (analysis?.recommendations ?? []).slice(0, RECOMMENDATION_LIMIT),
    nextLessonFocus,
    recent: recentConversations(conversations, RECENT_LIMIT).map((conversation) => ({
      conversation,
      agentName: agentName.get(conversation.agentId) ?? null,
    })),
  };
}

export function useDashboard(now: () => Date = () => new Date()) {
  return useServiceQuery((s) => loadDashboard(s, now()));
}
