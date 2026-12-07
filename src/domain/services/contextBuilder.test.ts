import { createInMemoryRepositories } from '../testing';
import type { Message } from '../types';
import { buildContext } from './contextBuilder';
import { createMemoryService } from './memoryService';
import { ensureDefaults } from './seed';

function msg(i: number, role: 'user' | 'assistant', status: Message['status'] = 'complete'): Message {
  return {
    id: `m${i}`,
    conversationId: 'c1',
    role,
    content: `message ${i} ${'x'.repeat(40)}`,
    status,
    error: null,
    userComment: null,
    createdAt: `2026-01-01T00:00:${String(i).padStart(2, '0')}.000Z`,
  };
}

async function setup() {
  const repos = createInMemoryRepositories();
  const { agents } = await ensureDefaults(repos);
  const agent = agents[0];
  const memory = createMemoryService(repos);
  return { repos, agent, memory };
}

describe('buildContext', () => {
  it('windows history to the last K complete messages', async () => {
    const { repos, agent } = await setup();
    const history = [
      ...Array.from({ length: 10 }, (_, i) => msg(i, i % 2 === 0 ? 'assistant' : 'user')),
      msg(10, 'assistant', 'failed'),
    ];
    const ctx = await buildContext(repos, { agent, history }, { historyWindow: 4 });
    expect(ctx.messages).toHaveLength(5);
    expect(ctx.messages[1].content).toContain('message 6');
    expect(ctx.inspection.history).toMatchObject({ included: 4, droppedByWindow: 6, skippedIncomplete: 1 });
  });

  it('drops lowest-priority items first and reports them', async () => {
    const { repos, agent, memory } = await setup();
    const pinned = await memory.add({ scope: 'agent', agentId: agent.id, kind: 'fact', content: 'PINNED fact', pinned: true });
    for (let i = 0; i < 5; i += 1) {
      await memory.add({ scope: 'global', kind: 'fact', content: `global fact ${i} ${'y'.repeat(200)}` });
    }
    const full = await buildContext(repos, { agent, history: [] }, { budgetTokens: 100_000 });
    expect(full.inspection.droppedItems).toBe(0);

    const budget = full.inspection.systemTokens - 100;
    const tight = await buildContext(repos, { agent, history: [] }, { budgetTokens: budget });
    const global = tight.inspection.sections.find((s) => s.id === 'global-memory');
    expect(global?.dropped.length).toBeGreaterThan(0);
    expect(tight.systemPrompt).toContain('PINNED fact');
    expect(tight.inspection.sections.find((s) => s.id === 'pinned-memory')?.items[0].refId).toBe(pinned.id);
    expect(tight.inspection.totalTokens).toBeLessThanOrEqual(budget + 20);

    const tiny = await buildContext(repos, { agent, history: [] }, { budgetTokens: 10 });
    expect(tiny.inspection.overBudget).toBe(true);
    expect(tiny.systemPrompt).toContain(agent.instructions.slice(0, 30));
  });

  it('respects useGlobalMemory and ignores proposed/rejected items', async () => {
    const { repos, agent, memory } = await setup();
    await memory.add({ scope: 'global', kind: 'fact', content: 'GLOBAL ONE' });
    await repos.memory.create({
      scope: 'agent',
      agentId: agent.id,
      conversationId: null,
      kind: 'fact',
      content: 'PROPOSED ONE',
      importance: 3,
      pinned: false,
      locked: false,
      status: 'proposed',
      source: 'ai',
      occurrences: 1,
    });
    const withGlobal = await buildContext(repos, { agent });
    expect(withGlobal.systemPrompt).toContain('GLOBAL ONE');
    expect(withGlobal.systemPrompt).not.toContain('PROPOSED ONE');
    const noGlobal = await buildContext(repos, { agent: { ...agent, useGlobalMemory: false } });
    expect(noGlobal.systemPrompt).not.toContain('GLOBAL ONE');
  });

  it('uses an injectable token estimator', async () => {
    const { repos, agent } = await setup();
    const ctx = await buildContext(repos, { agent }, { estimateTokens: () => 1 });
    expect(ctx.inspection.systemTokens).toBe(1);
  });
});
