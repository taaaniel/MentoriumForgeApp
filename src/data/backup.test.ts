/** @jest-environment node */
import { exportBackup, importBackup, validateBackup, type BackupFileV1 } from './backup';
import { createRepositories } from './createRepositories';
import { SCHEMA_VERSION } from './db/schemaVersion';
import { agentInput, analysis, conversationInput, memoryInput, providerInput, skillInput } from './testing/fixtures';
import { createDeterministicDeps, createTestDatabase, createTestRepositories } from './testing/testDb';

const EXPORTED_AT = '2026-12-04T12:00:00.000Z';

async function seed() {
  const { db, repos } = createTestRepositories();
  await repos.profile.upsert({ displayName: 'Wojtek', locale: 'pl', themePreference: 'system', learningGoals: ['angielski'], onboardingCompletedAt: null });
  const provider = await repos.providers.create(providerInput({ isDefault: true }));
  const agent = await repos.agents.create(agentInput({ providerId: provider.id, skillIds: ['s'] }));
  const skill = await repos.skills.create(skillInput());
  await repos.skills.update(skill.id, { instructions: 'v2' });
  const conv = await repos.conversations.create(conversationInput(agent.id));
  await repos.messages.append({ conversationId: conv.id, role: 'user', content: 'Cześć', status: 'complete', error: null, userComment: null });
  await repos.messages.append({ conversationId: conv.id, role: 'assistant', content: 'Hi!', status: 'complete', error: null, userComment: null });
  await repos.memory.create(memoryInput({ scope: 'agent', agentId: agent.id }));
  await repos.feedback.create({ conversationId: conv.id, original: analysis, edited: null, userComment: null, decisions: { 'goal:0': 'accepted' }, model: 'm' });
  await repos.lessonPlans.create({ agentId: agent.id, sourceConversationId: conv.id, focus: 'f', topics: ['t'], forcedTopics: [], notes: '', consumedAt: null });
  const root = await repos.flashcards.createDeck({ name: 'Root', parentId: null });
  const child = await repos.flashcards.createDeck({ name: 'Child', parentId: root.id });
  const card = await repos.flashcards.create({ deckId: child.id, type: 'code', front: 'a', back: 'b', tags: ['x'], status: 'active', sourceConversationId: conv.id, codeLanguage: 'typescript' });
  const prior = { state: 'new' as const, dueAt: '2026-01-01T00:00:00.000Z', stability: 0, stabilityFast: 0, difficulty: 0, scheduledDays: 0, learningStep: 0, reps: 0, lapses: 0, lastReviewAt: null };
  const [item] = await repos.reviews.createItems([{ flashcardId: card.id, kind: 'forward', ordinal: 0, ...prior }]);
  await repos.reviews.recordReview(
    item!.id,
    { ...prior, state: 'review', dueAt: '2026-01-05T00:00:00.000Z', stability: 3.9, stabilityFast: 3.1, difficulty: 3.5, scheduledDays: 4, reps: 1, lastReviewAt: '2026-01-01T00:00:00.000Z' },
    { reviewItemId: item!.id, flashcardId: card.id, rating: 'good', reviewedAt: '2026-01-01T00:00:00.000Z', durationMs: 4200, elapsedDays: 0, prior, stateAfter: 'review', dueAfter: '2026-01-05T00:00:00.000Z', scheduledDaysAfter: 4 },
  );
  await repos.reviews.updateSettings({ desiredRetention: 0.85, dailyNewLimit: 10 });
  await repos.goals.create({ title: 'g', description: '', horizon: 'short', status: 'active', source: 'user', agentId: agent.id, dueDate: null });
  await repos.habits.create({ title: 'h', agentId: agent.id, kind: 'flashcards', targetMinutes: 5, isActive: true, reminderTime: '08:00' });
  const topic = await repos.knowledge.upsertPath(['Frontend', 'React']);
  await repos.knowledge.addRating({ topicId: topic.id, conversationId: conv.id, score: 40, source: 'ai', note: 'n' });
  await repos.activity.log({ type: 'conversation', refId: conv.id, minutes: 12, day: '2026-01-01' });
  return { db, repos };
}

describe('backup', () => {
  it('exports every table with metadata', async () => {
    const { db } = await seed();
    const backup = await exportBackup(db, { appVersion: '1.0.0', now: () => EXPORTED_AT });
    expect(backup).toMatchObject({ format: 'mentorium-forge-backup', formatVersion: 1, schemaVersion: SCHEMA_VERSION, appVersion: '1.0.0', exportedAt: EXPORTED_AT });
    const counts = Object.fromEntries(Object.entries(backup.data).map(([k, v]) => [k, v.length]));
    expect(counts).toEqual({
      profile: 1, aiProviders: 1, agents: 1, appSkills: 1, appSkillVersions: 1, conversations: 1, messages: 2,
      memoryItems: 1, sessionFeedback: 1, lessonPlans: 1, decks: 2, flashcards: 1, goals: 1, habits: 1, activity: 1,
      reviewItems: 1, reviewLogs: 1, srsSettings: 1, knowledgeTopics: 2, knowledgeRatings: 1,
    });
    expect(JSON.stringify(backup)).not.toMatch(/apiKey|secret/i);
  });

  it('round-trips through JSON + validate + import (replace) into another database', async () => {
    const { db } = await seed();
    const backup = await exportBackup(db, { appVersion: '1.0.0', now: () => EXPORTED_AT });
    const json: unknown = JSON.parse(JSON.stringify(backup));
    const result = validateBackup(json);
    if (!result.ok) throw new Error(result.error);

    // Target already has unrelated data that must be wiped.
    const target = createTestDatabase();
    const targetRepos = createRepositories(target, createDeterministicDeps());
    await targetRepos.goals.create({ title: 'old', description: '', horizon: 'short', status: 'active', source: 'user', agentId: null, dueDate: null });

    // Put the child deck first to prove parent-first ordering on import.
    const shuffled: BackupFileV1 = { ...result.backup, data: { ...result.backup.data, decks: [...result.backup.data.decks].reverse(), knowledgeTopics: [...result.backup.data.knowledgeTopics].reverse() } };
    await importBackup(target, shuffled, { mode: 'replace' });

    const again = await exportBackup(target, { appVersion: '1.0.0', now: () => EXPORTED_AT });
    expect(again.data).toEqual(backup.data);
    const skillId = backup.data.appSkills[0]?.id ?? '';
    expect((await targetRepos.skills.history(skillId)).map((s) => s.version)).toEqual([2, 1]);
    expect((await targetRepos.providers.getDefault())?.id).toBe(backup.data.aiProviders[0]?.id);
  });

  it('rolls back the whole import on a constraint error', async () => {
    const { db } = await seed();
    const backup = await exportBackup(db, { appVersion: '1.0.0', now: () => EXPORTED_AT });
    const broken: BackupFileV1 = {
      ...backup,
      data: { ...backup.data, messages: [{ ...backup.data.messages[0]!, conversationId: 'missing' }] },
    };
    await expect(importBackup(db, broken, { mode: 'replace' })).rejects.toThrow();
    const after = await exportBackup(db, { appVersion: '1.0.0', now: () => EXPORTED_AT });
    expect(after.data).toEqual(backup.data);
  });

  it('rejects invalid or newer backups and strips unknown keys', async () => {
    const { db } = await seed();
    const backup = await exportBackup(db, { appVersion: '1.0.0', now: () => EXPORTED_AT });

    expect(validateBackup(null).ok).toBe(false);
    expect(validateBackup({ ...backup, format: 'other' }).ok).toBe(false);
    const badEnum = validateBackup({ ...backup, data: { ...backup.data, messages: [{ ...backup.data.messages[0], role: 'robot' }] } });
    expect(badEnum.ok).toBe(false);
    if (!badEnum.ok) expect(badEnum.error).toContain('data.messages.0.role');

    const newer = validateBackup({ ...backup, schemaVersion: SCHEMA_VERSION + 1 });
    expect(newer).toEqual({ ok: false, error: expect.stringContaining('newer') });
    await expect(importBackup(db, { ...backup, schemaVersion: SCHEMA_VERSION + 1 }, { mode: 'replace' })).rejects.toThrow(/newer/);

    const withSecret = validateBackup({
      ...backup,
      data: { ...backup.data, aiProviders: backup.data.aiProviders.map((p) => ({ ...p, apiKey: 'should-be-dropped' })) },
    });
    expect(withSecret.ok).toBe(true);
    if (withSecret.ok) expect(withSecret.backup.data.aiProviders[0]).not.toHaveProperty('apiKey');
  });
});

describe('backup compatibility', () => {
  it('accepts a schema-v1 backup without SRS tables or codeLanguage', async () => {
    const { db } = await seed();
    const backup = await exportBackup(db, { appVersion: '1.0.0', now: () => EXPORTED_AT });
    const { reviewItems: _i, reviewLogs: _l, srsSettings: _s, knowledgeTopics: _kt, knowledgeRatings: _kr, ...v1Data } = backup.data;
    const v1 = {
      ...backup,
      schemaVersion: 1,
      data: {
        ...v1Data,
        // Logs/items reference cards; a v1 file simply has none of them.
        flashcards: v1Data.flashcards.map(({ codeLanguage: _c, ...card }) => card),
      },
    };
    const result = validateBackup(JSON.parse(JSON.stringify(v1)));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.backup.data.reviewItems).toEqual([]);
    expect(result.backup.data.knowledgeTopics).toEqual([]);
    const target = createTestDatabase();
    await importBackup(target, result.backup, { mode: 'replace' });
    const restored = createRepositories(target, createDeterministicDeps());
    expect((await restored.flashcards.list())[0]).toMatchObject({ codeLanguage: null });
  });
});
