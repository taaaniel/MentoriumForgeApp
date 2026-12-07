import { toLocalDay, type Agent, type Conversation, type SessionFeedback } from '@/domain';

import { historyStrings as t } from './strings';

export interface HistoryItem {
  readonly conversation: Conversation;
  readonly agentName: string;
  readonly score: number | null;
  readonly pendingSuggestions: number;
}

export interface HistoryGroup {
  readonly day: string;
  readonly label: string;
  readonly items: readonly HistoryItem[];
}

export function dayLabel(day: string, now: Date, locale = 'pl-PL'): string {
  const today = toLocalDay(now);
  const y = new Date(now);
  y.setDate(y.getDate() - 1);
  if (day === today) return t.today;
  if (day === toLocalDay(y)) return t.yesterday;
  const [yy, mm, dd] = day.split('-').map(Number);
  return new Date(yy, (mm ?? 1) - 1, dd).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Joins conversations with agent names and feedback; newest first, grouped by local day. */
export function buildHistory(
  conversations: readonly Conversation[],
  agents: readonly Agent[],
  feedback: readonly SessionFeedback[],
  now: Date,
  agentFilter: string | null = null,
): { groups: HistoryGroup[]; toReview: HistoryItem[] } {
  const names = new Map(agents.map((a) => [a.id, a.name]));
  const byConversation = new Map(feedback.map((f) => [f.conversationId, f]));
  const items: HistoryItem[] = [...conversations]
    .filter((c) => !agentFilter || c.agentId === agentFilter)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .map((conversation) => {
      const fb = byConversation.get(conversation.id);
      const analysis = fb ? (fb.edited ?? fb.original) : null;
      return {
        conversation,
        agentName: names.get(conversation.agentId) ?? t.unknownAgent,
        score: analysis ? analysis.scores.overall : null,
        pendingSuggestions: fb ? Object.values(fb.decisions).filter((d) => d === 'pending').length : 0,
      };
    });
  const groups: HistoryGroup[] = [];
  for (const item of items) {
    const day = toLocalDay(new Date(item.conversation.startedAt));
    const last = groups[groups.length - 1];
    if (last && last.day === day) (last.items as HistoryItem[]).push(item);
    else groups.push({ day, label: dayLabel(day, now), items: [item] });
  }
  return { groups, toReview: items.filter((i) => i.pendingSuggestions > 0) };
}

export function describeItem(item: HistoryItem): string {
  const c = item.conversation;
  return [t.minutes(c.durationSec), t.status[c.status], item.score !== null ? t.score(item.score) : null].filter(Boolean).join(' · ');
}
