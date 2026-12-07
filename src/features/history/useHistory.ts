import { useState } from 'react';

import { useServiceQuery } from '@/app-services';
import type { Agent } from '@/domain';

import { buildHistory } from './groupHistory';

/** Learn tab view-model: session history (all agents or one) + feedback waiting for decisions. */
export function useHistory(now: () => Date = () => new Date()) {
  const [agentFilter, setAgentFilter] = useState<string | null>(null);
  const query = useServiceQuery(async ({ repos }) => {
    const [conversations, agents, feedback] = await Promise.all([
      repos.conversations.list({ limit: 300 }),
      repos.agents.list({ includeArchived: true }),
      repos.feedback.listRecent({ limit: 300 }),
    ]);
    return { conversations, agents, feedback };
  });
  const data = query.data;
  const view = data ? buildHistory(data.conversations, data.agents, data.feedback, now(), agentFilter) : null;
  const agentsWithSessions: Agent[] = data
    ? data.agents.filter((a) => data.conversations.some((c) => c.agentId === a.id))
    : [];
  return { ...query, view, agentFilter, setAgentFilter, agents: agentsWithSessions };
}
