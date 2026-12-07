import { useCallback } from 'react';

import { useAppServices, useServiceQuery } from '@/app-services';
import type { Goal, GoalStatus } from '@/domain';

import { groupGoals } from './goals';

export function useGoalsList() {
  const services = useAppServices();
  const query = useServiceQuery(async (s) => groupGoals(await s.repos.goals.list()));

  const setStatus = useCallback(
    async (id: string, status: GoalStatus) => {
      await services.repos.goals.update(id, { status });
      services.notifyDataChanged();
    },
    [services],
  );
  const remove = useCallback(
    async (id: string) => {
      await services.repos.goals.delete(id);
      services.notifyDataChanged();
    },
    [services],
  );
  return { ...query, setStatus, remove };
}

export function useGoalEditorData(goalId?: string) {
  const services = useAppServices();
  const query = useServiceQuery(async (s) => (await s.repos.goals.list()).find((g) => g.id === goalId) ?? null, [goalId]);

  const save = useCallback(
    async (value: { title: string; description: string; horizon: Goal['horizon']; dueDate: string | null }) => {
      if (goalId) {
        await services.repos.goals.update(goalId, value);
      } else {
        await services.repos.goals.create({ ...value, status: 'active', source: 'user', agentId: null });
      }
      services.notifyDataChanged();
    },
    [services, goalId],
  );
  const remove = useCallback(async () => {
    if (!goalId) return;
    await services.repos.goals.delete(goalId);
    services.notifyDataChanged();
  }, [services, goalId]);
  return { ...query, save, remove };
}
