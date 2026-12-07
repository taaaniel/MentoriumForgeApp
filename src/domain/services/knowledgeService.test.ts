import { createInMemoryRepositories, SAMPLE_ENGLISH_ANALYSIS } from '../testing';
import type { KnowledgeTopic, SessionAnalysis } from '../types';
import {
  computeMastery,
  computeNextReviewAt,
  createKnowledgeService,
  parseTopicPath,
  pickNextTopics,
  reviewIntervalDays,
} from './knowledgeService';

const NOW = new Date('2026-03-01T10:00:00.000Z');
const clock = () => NOW;

describe('parseTopicPath', () => {
  it('splits on > and friends, trims and drops empties', () => {
    expect(parseTopicPath('Frontend > React >  Rendering ')).toEqual(['Frontend', 'React', 'Rendering']);
    expect(parseTopicPath('A / B › C → D')).toEqual(['A', 'B', 'C', 'D']);
    expect(parseTopicPath(' > > ')).toEqual([]);
    expect(parseTopicPath('1>2>3>4>5>6')).toHaveLength(5);
    expect(parseTopicPath('x'.repeat(100))[0]).toHaveLength(60);
  });
});

describe('computeMastery', () => {
  it('is 0 without ratings and weights recent ratings more', () => {
    expect(computeMastery([])).toBe(0);
    expect(computeMastery([{ score: 80, createdAt: '2026-01-01' }])).toBe(80);
    const improving = computeMastery([
      { score: 20, createdAt: '2026-01-01' },
      { score: 90, createdAt: '2026-01-02' },
    ]);
    const declining = computeMastery([
      { score: 90, createdAt: '2026-01-01' },
      { score: 20, createdAt: '2026-01-02' },
    ]);
    expect(improving).toBe(Math.round((90 + 20 * 0.7) / 1.7));
    expect(improving).toBeGreaterThan(declining);
  });
});

describe('next review', () => {
  it('lower mastery is verified sooner', () => {
    const days = [0, 30, 60, 80, 95].map(reviewIntervalDays);
    expect(days).toEqual([1, 3, 7, 14, 30]);
    expect(computeNextReviewAt(10, NOW)).toBe('2026-03-02T10:00:00.000Z');
  });
});

describe('pickNextTopics', () => {
  const topic = (id: string, mastery: number, nextReviewAt: string | null): KnowledgeTopic => ({
    id, parentId: null, name: id, path: [id], mastery, nextReviewAt, createdAt: '', updatedAt: '',
  });
  it('puts due topics first, weakest first, and ignores unrated ones', () => {
    const topics = [
      topic('future-weak', 5, '2026-04-01T00:00:00.000Z'),
      topic('due-strong', 70, '2026-02-01T00:00:00.000Z'),
      topic('due-weak', 20, '2026-02-10T00:00:00.000Z'),
      topic('unrated', 0, null),
    ];
    expect(pickNextTopics(topics, NOW).map((t) => t.id)).toEqual(['due-weak', 'due-strong', 'future-weak']);
    expect(pickNextTopics(topics, NOW, { dueOnly: true, limit: 1 }).map((t) => t.id)).toEqual(['due-weak']);
  });
});

async function setup(analysis: SessionAnalysis) {
  const repos = createInMemoryRepositories();
  const conversation = await repos.conversations.create({
    agentId: 'a', mode: 'text', status: 'analyzed', title: 'T', startedAt: '2026-01-05T09:00:00.000Z',
    endedAt: null, durationSec: 0, userComment: null, lessonPlanId: null,
  });
  await repos.feedback.create({ conversationId: conversation.id, original: analysis, edited: null, userComment: null, decisions: {}, model: 'm' });
  return { repos, conversationId: conversation.id, service: createKnowledgeService(repos, clock) };
}

const reactAnalysis: SessionAnalysis = {
  ...SAMPLE_ENGLISH_ANALYSIS,
  mistakes: [
    { original: 'useEffect without deps', correction: 'add deps', explanation: 'Efekt odpala się za często', topic: 'Frontend > React > Rendering' },
    { original: 'no topic', correction: 'x', explanation: '' },
  ],
  knowledgeGaps: ['Frontend > React > Reconciliation'],
};

describe('knowledgeService', () => {
  it('applyAnalysis builds the tree, rates topics low and sets review dates', async () => {
    const { repos, conversationId, service } = await setup(reactAnalysis);
    const touched = await service.applyAnalysis(conversationId);
    expect(touched).toHaveLength(2);
    const topics = await repos.knowledge.listTopics();
    expect(topics.map((t) => t.path.join(' > '))).toEqual([
      'Frontend', 'Frontend > React', 'Frontend > React > Rendering', 'Frontend > React > Reconciliation',
    ]);
    const rendering = topics.find((t) => t.name === 'Rendering')!;
    const reconciliation = topics.find((t) => t.name === 'Reconciliation')!;
    expect(rendering).toMatchObject({ mastery: 30, nextReviewAt: '2026-03-04T10:00:00.000Z' });
    expect(reconciliation).toMatchObject({ mastery: 20, nextReviewAt: '2026-03-02T10:00:00.000Z' });
    // Parents average their children.
    expect(topics.find((t) => t.name === 'React')?.mastery).toBe(25);
    expect(topics.find((t) => t.name === 'Frontend')?.mastery).toBe(25);
    expect(topics.find((t) => t.name === 'React')?.nextReviewAt).toBeNull();
  });

  it('is idempotent and prefers the edited analysis', async () => {
    const { repos, conversationId, service } = await setup(reactAnalysis);
    await service.applyAnalysis(conversationId);
    await service.applyAnalysis(conversationId);
    const rendering = (await repos.knowledge.listTopics()).find((t) => t.name === 'Rendering')!;
    expect(await repos.knowledge.listRatings(rendering.id)).toHaveLength(1);

    const feedback = (await repos.feedback.getByConversation(conversationId))!;
    await repos.feedback.update(feedback.id, { edited: { ...reactAnalysis, mistakes: [], knowledgeGaps: ['State > Hooks'] } });
    await service.applyAnalysis(conversationId);
    expect((await repos.knowledge.listTopics()).some((t) => t.name === 'Hooks')).toBe(true);
  });

  it('returns nothing without feedback', async () => {
    const repos = createInMemoryRepositories();
    expect(await createKnowledgeService(repos, clock).applyAnalysis('none')).toEqual([]);
  });

  it('rateTopic adds a user rating and recomputes', async () => {
    const { repos, conversationId, service } = await setup(reactAnalysis);
    await service.applyAnalysis(conversationId);
    const rendering = (await repos.knowledge.listTopics()).find((t) => t.name === 'Rendering')!;
    const updated = await service.rateTopic(rendering.id, 100, 'umiem');
    expect(updated.mastery).toBe(Math.round((100 + 30 * 0.7) / 1.7));
    expect((await repos.knowledge.listRatings(rendering.id)).map((r) => r.source)).toEqual(['ai', 'user']);
  });

  it('getTopicDetails links mistakes, sessions and flashcards', async () => {
    const { repos, conversationId, service } = await setup(reactAnalysis);
    await service.applyAnalysis(conversationId);
    const deck = await repos.flashcards.createDeck({ name: 'D', parentId: null });
    await repos.flashcards.create({ deckId: deck.id, type: 'basic', front: 'What is Rendering?', back: 'b', tags: [], status: 'active', sourceConversationId: null });
    await repos.flashcards.create({ deckId: deck.id, type: 'basic', front: 'Other', back: 'b', tags: ['rendering'], status: 'active', sourceConversationId: null });
    await repos.flashcards.create({ deckId: deck.id, type: 'basic', front: 'Unrelated', back: 'b', tags: [], status: 'active', sourceConversationId: null });
    await repos.memory.create({
      scope: 'global', agentId: null, conversationId: null, kind: 'mistake', content: 'Myli Rendering z mountowaniem',
      importance: 3, pinned: false, locked: false, status: 'active', source: 'ai', occurrences: 1,
    });
    const rendering = (await repos.knowledge.listTopics()).find((t) => t.name === 'Rendering')!;
    const details = await service.getTopicDetails(rendering.id);
    expect(details?.conversations.map((c) => c.id)).toEqual([conversationId]);
    expect(details?.mistakes.map((m) => m.text)).toEqual(['useEffect without deps', 'Myli Rendering z mountowaniem']);
    expect(details?.flashcards).toHaveLength(2);
    expect(details?.ratings).toHaveLength(1);
    expect(await service.getTopicDetails('missing')).toBeNull();
  });

  it('suggestNextTopics returns the weakest due topics', async () => {
    const { conversationId, service } = await setup(reactAnalysis);
    await service.applyAnalysis(conversationId);
    expect(await service.suggestNextTopics({ dueOnly: true })).toEqual([]);
    expect((await service.suggestNextTopics()).map((t) => t.name)).toEqual(['Reconciliation', 'Rendering']);
  });
});
