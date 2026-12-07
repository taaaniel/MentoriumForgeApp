/** @jest-environment node */
import { createRepositories } from '../createRepositories';
import { NotFoundError } from '../errors';
import {
  agentInput,
  analysis,
  conversationInput,
  memoryInput,
  providerInput,
  skillInput,
} from '../testing/fixtures';
import { createTestDatabase, createTestRepositories } from '../testing/testDb';

describe('ProfileRepository', () => {
  it('upserts a single row and patches it', async () => {
    const { repos } = createTestRepositories();
    expect(await repos.profile.get()).toBeNull();
    await expect(repos.profile.update({ displayName: 'X' })).rejects.toBeInstanceOf(NotFoundError);

    const created = await repos.profile.upsert({
      displayName: 'Wojtek',
      locale: 'pl',
      themePreference: 'system',
      learningGoals: ['angielski', 'React'],
      onboardingCompletedAt: null,
    });
    expect(created).toMatchObject({ id: 'id-1', learningGoals: ['angielski', 'React'] });

    const again = await repos.profile.upsert({
      displayName: 'Wojciech',
      locale: 'en',
      themePreference: 'dark',
      learningGoals: [],
      onboardingCompletedAt: '2026-01-02T00:00:00.000Z',
    });
    expect(again.id).toBe(created.id);
    expect(again.createdAt).toBe(created.createdAt);
    expect(again.updatedAt > created.updatedAt).toBe(true);
    expect(again.learningGoals).toEqual([]);

    const patched = await repos.profile.update({ themePreference: 'light', displayName: undefined });
    expect(patched).toMatchObject({ displayName: 'Wojciech', themePreference: 'light', locale: 'en' });
    expect(await repos.profile.get()).toEqual(patched);
  });
});

describe('ProviderRepository', () => {
  it('round-trips JSON params and keeps a single default', async () => {
    const { repos } = createTestRepositories();
    const a = await repos.providers.create(providerInput({ name: 'A', isDefault: true }));
    const b = await repos.providers.create(providerInput({ name: 'B', kind: 'ollama', params: {} }));
    expect(await repos.providers.get(a.id)).toEqual(a);
    expect((await repos.providers.get(a.id))?.params).toEqual({ temperature: 0.7, maxTokens: 1024 });
    expect((await repos.providers.getDefault())?.id).toBe(a.id);

    await repos.providers.setDefault(b.id);
    expect((await repos.providers.getDefault())?.id).toBe(b.id);
    expect((await repos.providers.get(a.id))?.isDefault).toBe(false);

    // create/update with isDefault also enforce uniqueness
    const c = await repos.providers.create(providerInput({ name: 'C', isDefault: true }));
    expect((await repos.providers.list()).filter((p) => p.isDefault).map((p) => p.id)).toEqual([c.id]);
    await repos.providers.update(a.id, { isDefault: true, defaultModel: 'model-b' });
    const list = await repos.providers.list();
    expect(list.filter((p) => p.isDefault).map((p) => p.id)).toEqual([a.id]);
    expect(list[0]).toMatchObject({ id: a.id, defaultModel: 'model-b' });
    expect(list).toHaveLength(3);

    await expect(repos.providers.setDefault('missing')).rejects.toBeInstanceOf(NotFoundError);
    await repos.providers.delete(a.id);
    expect(await repos.providers.getDefault()).toBeNull();
    expect(await repos.providers.list()).toHaveLength(2);
  });

  it('nulls agent.providerId when the provider is deleted', async () => {
    const { repos } = createTestRepositories();
    const p = await repos.providers.create(providerInput());
    const agent = await repos.agents.create(agentInput({ providerId: p.id }));
    await repos.providers.delete(p.id);
    expect((await repos.agents.get(agent.id))?.providerId).toBeNull();
  });
});

describe('AgentRepository', () => {
  it('creates, updates, archives and lists', async () => {
    const { repos } = createTestRepositories();
    const a = await repos.agents.create(agentInput());
    const b = await repos.agents.create(agentInput({ name: 'Study', templateId: 'study-assistant', skillIds: ['s1', 's2'] }));
    expect(await repos.agents.get(b.id)).toEqual(b);
    expect((await repos.agents.get(b.id))?.useGlobalMemory).toBe(true);

    const updated = await repos.agents.update(a.id, { goals: ['C1'], useGlobalMemory: false, model: 'm' });
    expect(updated).toMatchObject({ goals: ['C1'], useGlobalMemory: false, model: 'm', name: 'English Coach' });
    expect(updated.updatedAt > a.updatedAt).toBe(true);

    await repos.agents.archive(a.id);
    expect((await repos.agents.list()).map((x) => x.id)).toEqual([b.id]);
    expect((await repos.agents.list({ includeArchived: true })).map((x) => x.id)).toEqual([a.id, b.id]);
    expect((await repos.agents.get(a.id))?.archivedAt).not.toBeNull();
    await expect(repos.agents.update('nope', { name: 'x' })).rejects.toBeInstanceOf(NotFoundError);
  });

  it('hard delete removes agent-scoped memory and lesson plans but keeps conversations', async () => {
    const { repos } = createTestRepositories();
    const agent = await repos.agents.create(agentInput());
    const other = await repos.agents.create(agentInput({ name: 'Other' }));
    const conv = await repos.conversations.create(conversationInput(agent.id));
    await repos.memory.create(memoryInput({ scope: 'agent', agentId: agent.id }));
    const otherMem = await repos.memory.create(memoryInput({ scope: 'agent', agentId: other.id }));
    const globalMem = await repos.memory.create(memoryInput());
    await repos.lessonPlans.create({
      agentId: agent.id,
      sourceConversationId: conv.id,
      focus: 'f',
      topics: [],
      forcedTopics: [],
      notes: '',
      consumedAt: null,
    });
    const goal = await repos.goals.create({
      title: 'g',
      description: '',
      horizon: 'short',
      status: 'active',
      source: 'user',
      agentId: agent.id,
      dueDate: null,
    });

    await repos.agents.delete(agent.id);
    expect(await repos.agents.get(agent.id)).toBeNull();
    expect((await repos.memory.list()).map((m) => m.id).sort()).toEqual([globalMem.id, otherMem.id].sort());
    expect(await repos.lessonPlans.getPending(agent.id)).toBeNull();
    expect(await repos.conversations.get(conv.id)).not.toBeNull();
    expect((await repos.goals.list()).find((g) => g.id === goal.id)?.agentId).toBeNull();
  });
});

describe('SkillRepository', () => {
  it('versions on update and returns history newest first', async () => {
    const { repos } = createTestRepositories();
    const skill = await repos.skills.create(skillInput());
    expect(await repos.skills.getBySlug('english-coach')).toEqual(skill);
    expect(await repos.skills.getBySlug('missing')).toBeNull();

    const v2 = await repos.skills.update(skill.id, { instructions: 'Be kinder.', version: 99 });
    expect(v2.version).toBe(2);
    expect(v2.instructions).toBe('Be kinder.');
    const v3 = await repos.skills.update(skill.id, { metadata: { author: 'me' }, isActive: false });
    expect(v3).toMatchObject({ version: 3, metadata: { author: 'me' }, isActive: false, instructions: 'Be kinder.' });

    const history = await repos.skills.history(skill.id);
    expect(history.map((s) => s.version)).toEqual([3, 2, 1]);
    expect(history[2]).toEqual(skill);
    expect(history.every((s) => s.id === skill.id)).toBe(true);

    expect(await repos.skills.list({ activeOnly: true })).toEqual([]);
    expect(await repos.skills.list()).toHaveLength(1);

    await repos.skills.delete(skill.id);
    expect(await repos.skills.history(skill.id)).toEqual([]);
  });

  it('enforces unique slugs', async () => {
    const { repos } = createTestRepositories();
    await repos.skills.create(skillInput());
    await expect(repos.skills.create(skillInput())).rejects.toThrow();
  });
});

describe('ConversationRepository + MessageRepository', () => {
  it('lists newest first, finds the active one and cascades deletes', async () => {
    const { repos, db } = createTestRepositories();
    const agent = await repos.agents.create(agentInput());
    const old = await repos.conversations.create(conversationInput(agent.id, { startedAt: '2026-01-01T09:00:00.000Z' }));
    const recent = await repos.conversations.create(conversationInput(agent.id, { startedAt: '2026-01-01T11:00:00.000Z' }));
    const ended = await repos.conversations.create(
      conversationInput(agent.id, { startedAt: '2026-01-01T12:00:00.000Z', status: 'ended' }),
    );
    await repos.conversations.create(conversationInput('other-agent', { startedAt: '2026-01-01T13:00:00.000Z' }));

    expect((await repos.conversations.list({ agentId: agent.id })).map((c) => c.id)).toEqual([ended.id, recent.id, old.id]);
    expect(await repos.conversations.list({ limit: 2 })).toHaveLength(2);
    expect((await repos.conversations.findActive(agent.id))?.id).toBe(recent.id);
    expect(await repos.conversations.findActive('nobody')).toBeNull();

    const upd = await repos.conversations.update(recent.id, { status: 'ended', durationSec: 300, endedAt: '2026-01-01T11:05:00.000Z' });
    expect(upd).toMatchObject({ status: 'ended', durationSec: 300 });
    expect((await repos.conversations.findActive(agent.id))?.id).toBe(old.id);

    const m1 = await repos.messages.append({ conversationId: old.id, role: 'user', content: 'Cześć 👋', status: 'complete', error: null, userComment: null });
    const m2 = await repos.messages.append({ conversationId: old.id, role: 'assistant', content: '', status: 'pending', error: null, userComment: null });
    const done = await repos.messages.update(m2.id, { content: 'Hello!', status: 'complete', userComment: 'nice' });
    expect(done).toMatchObject({ content: 'Hello!', status: 'complete', userComment: 'nice', createdAt: m2.createdAt });
    expect((await repos.messages.listByConversation(old.id)).map((m) => m.id)).toEqual([m1.id, m2.id]);
    await expect(repos.messages.append({ conversationId: 'missing', role: 'user', content: 'x', status: 'complete', error: null, userComment: null })).rejects.toThrow();

    const fb = await repos.feedback.create({ conversationId: old.id, original: analysis, edited: null, userComment: null, decisions: {}, model: 'm' });
    const convMem = await repos.memory.create(memoryInput({ scope: 'conversation', conversationId: old.id }));

    await repos.conversations.delete(old.id);
    expect(await repos.messages.listByConversation(old.id)).toEqual([]);
    expect(await repos.feedback.getByConversation(old.id)).toBeNull();
    expect(await repos.memory.get(convMem.id)).toBeNull();
    expect(await repos.feedback.listRecent({ limit: 10 })).not.toContainEqual(fb);
    expect(db.$client.prepare('SELECT COUNT(*) AS n FROM messages').get()).toEqual({ n: 0 });
  });

  it('orders messages with identical timestamps by insertion', async () => {
    const fixed = '2026-01-01T00:00:00.000Z';
    const db = createTestDatabase();
    let n = 0;
    const r = createRepositories(db, { newId: () => `z-${100 - ++n}`, now: () => fixed });
    const conv = await r.conversations.create(conversationInput('a'));
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) {
      ids.push((await r.messages.append({ conversationId: conv.id, role: 'user', content: `${i}`, status: 'complete', error: null, userComment: null })).id);
    }
    expect((await r.messages.listByConversation(conv.id)).map((m) => m.id)).toEqual(ids);
  });
});

describe('MemoryRepository', () => {
  it('filters by scope, agent (incl. null), kinds and statuses', async () => {
    const { repos } = createTestRepositories();
    const g1 = await repos.memory.create(memoryInput({ kind: 'fact', importance: 2 }));
    const g2 = await repos.memory.create(memoryInput({ kind: 'preference', status: 'proposed', source: 'ai' }));
    const a1 = await repos.memory.create(memoryInput({ scope: 'agent', agentId: 'agent-1', kind: 'mistake', importance: 5 }));
    const a2 = await repos.memory.create(memoryInput({ scope: 'agent', agentId: 'agent-2', kind: 'mistake', pinned: true, importance: 1 }));

    const ids = async (q?: Parameters<typeof repos.memory.list>[0]) => (await repos.memory.list(q)).map((m) => m.id);
    // ordering: pinned first, then importance desc
    expect(await ids()).toEqual([a2.id, a1.id, g2.id, g1.id]);
    expect(await ids({ scope: 'global' })).toEqual([g2.id, g1.id]);
    expect(await ids({ agentId: null })).toEqual([g2.id, g1.id]);
    expect(await ids({ agentId: 'agent-1' })).toEqual([a1.id]);
    expect(await ids({ kinds: ['mistake'] })).toEqual([a2.id, a1.id]);
    expect(await ids({ statuses: ['proposed'] })).toEqual([g2.id]);
    expect(await ids({ scope: 'agent', agentId: 'agent-2', kinds: ['mistake'], statuses: ['active'] })).toEqual([a2.id]);
    expect(await ids({ kinds: [] })).toEqual([]);

    const upd = await repos.memory.update(g1.id, { occurrences: 3, locked: true, status: 'archived' });
    expect(upd).toMatchObject({ occurrences: 3, locked: true, status: 'archived', content: g1.content });
    await repos.memory.delete(g1.id);
    expect(await repos.memory.get(g1.id)).toBeNull();
  });
});

describe('FeedbackRepository', () => {
  it('round-trips analysis JSON, updates mutable fields and lists recent by agent', async () => {
    const { repos } = createTestRepositories();
    const c1 = await repos.conversations.create(conversationInput('agent-1'));
    const c2 = await repos.conversations.create(conversationInput('agent-2'));
    const c3 = await repos.conversations.create(conversationInput('agent-1'));
    const f1 = await repos.feedback.create({ conversationId: c1.id, original: analysis, edited: null, userComment: null, decisions: { 'flashcard:0': 'pending' }, model: 'm' });
    const f2 = await repos.feedback.create({ conversationId: c2.id, original: analysis, edited: null, userComment: null, decisions: {}, model: 'm' });
    const f3 = await repos.feedback.create({ conversationId: c3.id, original: analysis, edited: null, userComment: null, decisions: {}, model: 'm' });

    expect(await repos.feedback.getByConversation(c1.id)).toEqual(f1);
    expect((await repos.feedback.getByConversation(c1.id))?.original).toEqual(analysis);

    const edited = { ...analysis, summary: 'Edited by user' };
    const upd = await repos.feedback.update(f1.id, { edited, userComment: 'ok', decisions: { 'flashcard:0': 'accepted' } });
    expect(upd).toMatchObject({ edited, userComment: 'ok', decisions: { 'flashcard:0': 'accepted' }, original: analysis });

    expect((await repos.feedback.listRecent({ limit: 10 })).map((f) => f.id)).toEqual([f3.id, f2.id, f1.id]);
    expect((await repos.feedback.listRecent({ limit: 1 })).map((f) => f.id)).toEqual([f3.id]);
    expect((await repos.feedback.listRecent({ agentId: 'agent-1', limit: 10 })).map((f) => f.id)).toEqual([f3.id, f1.id]);
    expect((await repos.feedback.listRecent({ agentId: 'agent-1', limit: 10 }))[1]).toEqual(upd);

    await expect(
      repos.feedback.create({ conversationId: c1.id, original: analysis, edited: null, userComment: null, decisions: {}, model: 'm' }),
    ).rejects.toThrow();
  });
});

describe('LessonPlanRepository', () => {
  it('returns the latest unconsumed plan', async () => {
    const { repos } = createTestRepositories();
    const agent = await repos.agents.create(agentInput());
    const base = { agentId: agent.id, sourceConversationId: null, focus: 'A', topics: ['x'], forcedTopics: [], notes: '', consumedAt: null };
    const p1 = await repos.lessonPlans.create(base);
    const p2 = await repos.lessonPlans.create({ ...base, focus: 'B', forcedTopics: ['y'] });
    expect(await repos.lessonPlans.getPending(agent.id)).toEqual(p2);
    await repos.lessonPlans.update(p2.id, { consumedAt: '2026-02-01T00:00:00.000Z' });
    expect(await repos.lessonPlans.getPending(agent.id)).toEqual(p1);
    const upd = await repos.lessonPlans.update(p1.id, { topics: ['z'] });
    expect(upd).toMatchObject({ topics: ['z'], createdAt: p1.createdAt });
  });
});

describe('FlashcardRepository', () => {
  it('manages decks and cards with filters', async () => {
    const { repos } = createTestRepositories();
    const root = await repos.flashcards.createDeck({ name: 'English', parentId: null });
    const child = await repos.flashcards.createDeck({ name: 'Verbs', parentId: root.id });
    expect(await repos.flashcards.listDecks()).toEqual([root, child]);

    const card = await repos.flashcards.create({ deckId: child.id, type: 'basic', front: 'go', back: 'went / gone', tags: ['verbs'], status: 'proposed', sourceConversationId: null });
    const card2 = await repos.flashcards.create({ deckId: root.id, type: 'cloze', front: '{{c1::gone}}', back: '', tags: [], status: 'active', sourceConversationId: null });
    expect(await repos.flashcards.list({ deckId: child.id })).toEqual([card]);
    expect((await repos.flashcards.list({ statuses: ['active'] })).map((c) => c.id)).toEqual([card2.id]);
    expect(await repos.flashcards.list()).toHaveLength(2);

    const upd = await repos.flashcards.update(card.id, { status: 'active', tags: ['verbs', 'irregular'] });
    expect(upd).toMatchObject({ status: 'active', tags: ['verbs', 'irregular'] });
    await repos.flashcards.delete(card2.id);
    expect(await repos.flashcards.list()).toHaveLength(1);
    await expect(repos.flashcards.create({ ...card, deckId: 'missing' })).rejects.toThrow();
  });
});

describe('GoalRepository + HabitRepository + ActivityRepository', () => {
  it('CRUD goals', async () => {
    const { repos } = createTestRepositories();
    const g = await repos.goals.create({ title: 'C1', description: 'Zdać egzamin', horizon: 'long', status: 'proposed', source: 'ai', agentId: null, dueDate: '2026-06-30T00:00:00.000Z' });
    expect(await repos.goals.list()).toEqual([g]);
    expect(await repos.goals.update(g.id, { status: 'active' })).toMatchObject({ status: 'active', dueDate: g.dueDate });
    await repos.goals.delete(g.id);
    expect(await repos.goals.list()).toEqual([]);
  });

  it('CRUD habits', async () => {
    const { repos } = createTestRepositories();
    const h = await repos.habits.create({ title: 'Rozmowa', agentId: null, kind: 'conversation', targetMinutes: 10, isActive: true, reminderTime: '07:30' });
    expect(await repos.habits.list()).toEqual([h]);
    expect(await repos.habits.update(h.id, { isActive: false, reminderTime: null })).toMatchObject({ isActive: false, reminderTime: null, title: 'Rozmowa' });
    await expect(repos.habits.update('missing', { isActive: true })).rejects.toBeInstanceOf(NotFoundError);
  });

  it('activity listBetween is inclusive on both ends', async () => {
    const { repos } = createTestRepositories();
    for (const day of ['2026-01-31', '2026-02-01', '2026-02-15', '2026-02-28', '2026-03-01']) {
      await repos.activity.log({ type: 'review', refId: null, minutes: 5, day });
    }
    const feb = await repos.activity.listBetween('2026-02-01', '2026-02-28');
    expect(feb.map((e) => e.day)).toEqual(['2026-02-01', '2026-02-15', '2026-02-28']);
    expect(await repos.activity.listBetween('2026-04-01', '2026-04-30')).toEqual([]);
  });
});

describe('KnowledgeRepository', () => {
  it('upsertPath creates missing parents once and is case-insensitive', async () => {
    const { repos } = createTestRepositories();
    const leaf = await repos.knowledge.upsertPath(['Frontend', 'React', 'Rendering']);
    expect(leaf).toMatchObject({ name: 'Rendering', path: ['Frontend', 'React', 'Rendering'], mastery: 0, nextReviewAt: null });
    const again = await repos.knowledge.upsertPath(['frontend', 'react', 'rendering']);
    expect(again.id).toBe(leaf.id);
    const topics = await repos.knowledge.listTopics();
    expect(topics.map((t) => t.name)).toEqual(['Frontend', 'React', 'Rendering']);
    expect(topics[2]?.parentId).toBe(topics[1]?.id);
    expect(topics[0]?.parentId).toBeNull();
    await expect(repos.knowledge.upsertPath([])).rejects.toThrow();
  });

  it('updates topics, records ratings in order and cascades deletes', async () => {
    const { repos } = createTestRepositories();
    const leaf = await repos.knowledge.upsertPath(['A', 'B', 'C']);
    const mid = (await repos.knowledge.listTopics())[1]!;
    expect(await repos.knowledge.updateTopic(leaf.id, { mastery: 40, nextReviewAt: '2026-02-01T00:00:00.000Z' })).toMatchObject({ mastery: 40, nextReviewAt: '2026-02-01T00:00:00.000Z' });
    await expect(repos.knowledge.updateTopic('missing', { mastery: 1 })).rejects.toBeInstanceOf(NotFoundError);
    await repos.knowledge.addRating({ topicId: leaf.id, conversationId: null, score: 30, source: 'ai', note: 'x' });
    await repos.knowledge.addRating({ topicId: leaf.id, conversationId: null, score: 60, source: 'user', note: '' });
    expect((await repos.knowledge.listRatings(leaf.id)).map((r) => r.score)).toEqual([30, 60]);
    await expect(repos.knowledge.addRating({ topicId: 'missing', conversationId: null, score: 1, source: 'ai', note: '' })).rejects.toBeInstanceOf(NotFoundError);
    await repos.knowledge.deleteTopic(mid.id);
    expect((await repos.knowledge.listTopics()).map((t) => t.name)).toEqual(['A']);
    expect(await repos.knowledge.listRatings(leaf.id)).toEqual([]);
  });
});
