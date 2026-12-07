import type { Agent, Conversation, SessionFeedback } from '@/domain';
import { SAMPLE_ENGLISH_ANALYSIS } from '@/domain/testing';

import { buildHistory, describeItem } from './groupHistory';

const conv = (id: string, startedAt: string, status: Conversation['status'], agentId = 'a1'): Conversation => ({
  id,
  agentId,
  mode: 'text',
  status,
  title: `Sesja ${id}`,
  startedAt,
  endedAt: null,
  durationSec: 600,
  userComment: null,
  lessonPlanId: null,
});

const agent = { id: 'a1', name: 'English Coach' } as Pick<Agent, 'id' | 'name'>;
const feedback = {
  conversationId: 'c1',
  original: SAMPLE_ENGLISH_ANALYSIS,
  edited: null,
  decisions: { 'memory:0': 'pending', 'goal:0': 'accepted' },
} as Pick<SessionFeedback, 'conversationId' | 'original' | 'edited' | 'decisions'>;

describe('buildHistory', () => {
  const now = new Date(2026, 0, 6, 12, 0, 0);
  const conversations = [
    conv('c1', new Date(2026, 0, 5, 10).toISOString(), 'analyzed'),
    conv('c2', new Date(2026, 0, 6, 9).toISOString(), 'active'),
    conv('c3', new Date(2026, 0, 6, 8).toISOString(), 'ended', 'other'),
  ];

  it('groups by local day, newest first, with labels', () => {
    const { groups } = buildHistory(conversations, [agent as Agent], [feedback as SessionFeedback], now);
    expect(groups.map((g) => g.label)).toEqual(['Dzisiaj', 'Wczoraj']);
    expect(groups[0].items.map((i) => i.conversation.id)).toEqual(['c2', 'c3']);
    expect(groups[0].items[1].agentName).toBe('Usunięty agent');
  });

  it('lists feedback with pending suggestions and describes scores', () => {
    const { toReview, groups } = buildHistory(conversations, [agent as Agent], [feedback as SessionFeedback], now);
    expect(toReview.map((i) => i.conversation.id)).toEqual(['c1']);
    expect(describeItem(groups[1].items[0])).toBe('10 min · Przeanalizowana · Wynik 72');
  });

  it('filters by agent', () => {
    const { groups } = buildHistory(conversations, [agent as Agent], [], now, 'other');
    expect(groups.flatMap((g) => g.items.map((i) => i.conversation.id))).toEqual(['c3']);
  });
});
