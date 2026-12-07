import { useCallback, useMemo, useState } from 'react';

import { useAppServices, useServiceQuery } from '@/app-services';
import type { Agent, Id, MemoryItem, MemoryKind, MemoryStatus, NewMemoryInput, MemoryEdit } from '@/domain';

import { errorMessage } from '../settings/strings';

export type ScopeFilter = 'all' | 'global' | 'agent';
export type ListStatus = Extract<MemoryStatus, 'active' | 'proposed' | 'archived'>;

export interface MemoryFilters {
  readonly scope: ScopeFilter;
  /** Only with scope 'agent'; null → every agent-scoped item. */
  readonly agentId: Id | null;
  readonly kind: MemoryKind | 'all';
  readonly status: ListStatus;
  readonly search: string;
}

export const initialMemoryFilters: MemoryFilters = {
  scope: 'all',
  agentId: null,
  kind: 'all',
  status: 'active',
  search: '',
};

export interface MemoryScreenData {
  readonly items: readonly MemoryItem[];
  /** Proposals matching scope/kind/search (shown above the list unless status = proposed). */
  readonly pending: readonly MemoryItem[];
  readonly agents: readonly Agent[];
}

/** View-model of /settings/memory. Every write goes through services.memory. */
export function useMemoryScreen() {
  const { memory, notifyDataChanged } = useAppServices();
  const [filters, setFilters] = useState<MemoryFilters>(initialMemoryFilters);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const query = useServiceQuery(
    async ({ memory: svc, repos: r }): Promise<MemoryScreenData> => {
      const base = {
        scope: filters.scope === 'all' ? undefined : filters.scope,
        agentId: filters.scope === 'agent' && filters.agentId ? filters.agentId : undefined,
        kinds: filters.kind === 'all' ? undefined : [filters.kind],
        search: filters.search.trim() || undefined,
      };
      const [items, pending, agents] = await Promise.all([
        svc.list({ ...base, statuses: [filters.status] }),
        filters.status === 'proposed' ? Promise.resolve([]) : svc.list({ ...base, statuses: ['proposed'] }),
        r.agents.list({ includeArchived: true }),
      ]);
      return { items, pending, agents };
    },
    [filters],
  );

  const agentNames = useMemo(
    () => new Map((query.data?.agents ?? []).map((a) => [a.id, a.name] as const)),
    [query.data?.agents],
  );

  const run = useCallback(
    async (key: string, task: () => Promise<unknown>): Promise<boolean> => {
      setBusyId(key);
      setError(null);
      try {
        await task();
        notifyDataChanged();
        return true;
      } catch (e) {
        setError(errorMessage(e));
        return false;
      } finally {
        setBusyId(null);
      }
    },
    [notifyDataChanged],
  );

  return {
    filters,
    setFilters: (patch: Partial<MemoryFilters>) => setFilters((f) => ({ ...f, ...patch })),
    data: query.data,
    loading: query.loading && !query.data,
    loadError: query.error,
    reload: query.reload,
    agentNames,
    activeAgents: (query.data?.agents ?? []).filter((a) => !a.archivedAt),
    busyId,
    error,
    pin: (item: MemoryItem) => run(item.id, () => memory.setPinned(item.id, !item.pinned)),
    lock: (item: MemoryItem) => run(item.id, () => memory.setLocked(item.id, !item.locked)),
    edit: (id: Id, patch: MemoryEdit) => run(id, () => memory.edit(id, patch)),
    remove: (id: Id) => run(id, () => memory.remove(id)),
    approve: (id: Id, edits?: MemoryEdit) => run(id, () => memory.approve(id, edits)),
    reject: (id: Id) => run(id, () => memory.reject(id)),
    add: (input: NewMemoryInput) => run('new', () => memory.add(input)),
  };
}
