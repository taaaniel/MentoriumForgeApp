import { act, renderHook, waitFor } from '@testing-library/react-native';

import { ensureDefaults } from '@/domain';

import { createTestServices, createTestWrapper } from '../conversation/testing/testServices';
import { useAgentsList } from './useAgentsList';

describe('useAgentsList', () => {
  it('lists agents and supports clone, archive, restore and delete', async () => {
    const { services, repos } = createTestServices();
    const seed = await ensureDefaults(repos);
    const first = seed.agents[0];
    const { result } = await renderHook(() => useAgentsList(), { wrapper: createTestWrapper(services) });
    await waitFor(() => expect(result.current.data?.agents.length).toBe(seed.agents.length));

    await act(async () => {
      await result.current.clone(first);
    });
    await waitFor(() => expect(result.current.data?.agents.some((r) => r.agent.name === `${first.name} (kopia)`)).toBe(true));

    await act(async () => {
      await result.current.archive(first);
    });
    await waitFor(() => expect(result.current.data?.archived.map((a) => a.id)).toEqual([first.id]));

    await act(async () => {
      await result.current.restore(first);
    });
    await waitFor(() => expect(result.current.data?.archived).toHaveLength(0));

    await act(async () => {
      await result.current.remove(first);
    });
    await waitFor(() => expect(result.current.data?.agents.some((r) => r.agent.id === first.id)).toBe(false));
  });

  it('marks agents with an active conversation', async () => {
    const { services, repos } = createTestServices();
    const seed = await ensureDefaults(repos);
    await repos.conversations.create({
      agentId: seed.agents[0].id,
      mode: 'text',
      status: 'active',
      title: 'x',
      startedAt: '2026-01-05T09:00:00.000Z',
      endedAt: null,
      durationSec: 0,
      userComment: null,
      lessonPlanId: null,
    });
    const { result } = await renderHook(() => useAgentsList(), { wrapper: createTestWrapper(services) });
    await waitFor(() => expect(result.current.data?.agents[0].active?.title).toBe('x'));
  });
});
