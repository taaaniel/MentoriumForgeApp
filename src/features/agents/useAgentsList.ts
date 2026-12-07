import { useCallback, useState } from 'react';

import { useAppServices, useServiceQuery } from '@/app-services';
import { errorMessage, type Agent, type Conversation } from '@/domain';

import { cloneAgentInput } from './agentForm';
import { agentStrings as t } from './strings';

export interface AgentRow {
  readonly agent: Agent;
  /** Active (resumable) conversation, if any. */
  readonly active: Conversation | null;
}

export interface AgentsData {
  readonly agents: readonly AgentRow[];
  readonly archived: readonly Agent[];
}

/** Agents tab view-model: list + active sessions + clone / archive / restore / delete. */
export function useAgentsList() {
  const services = useAppServices();
  const { repos, notifyDataChanged } = services;
  const query = useServiceQuery<AgentsData>(async ({ repos: r }) => {
    const all = await r.agents.list({ includeArchived: true });
    const live = all.filter((a) => !a.archivedAt);
    const agents = await Promise.all(live.map(async (agent) => ({ agent, active: await r.conversations.findActive(agent.id) })));
    return { agents, archived: all.filter((a) => a.archivedAt) };
  });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const run = useCallback(
    async (id: string, action: () => Promise<unknown>) => {
      setBusyId(id);
      setActionError(null);
      try {
        await action();
        notifyDataChanged();
        return true;
      } catch (error) {
        setActionError(`${t.actionError}: ${errorMessage(error)}`);
        return false;
      } finally {
        setBusyId(null);
      }
    },
    [notifyDataChanged],
  );

  return {
    ...query,
    busyId,
    actionError,
    dismissError: () => setActionError(null),
    clone: (agent: Agent) => run(agent.id, () => repos.agents.create(cloneAgentInput(agent, t.copySuffix))),
    archive: (agent: Agent) => run(agent.id, () => repos.agents.archive(agent.id)),
    restore: (agent: Agent) => run(agent.id, () => repos.agents.update(agent.id, { archivedAt: null })),
    remove: (agent: Agent) => run(agent.id, () => repos.agents.delete(agent.id)),
  };
}
