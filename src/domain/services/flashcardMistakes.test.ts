import { createInMemoryRepositories, SAMPLE_ENGLISH_ANALYSIS } from '../testing';
import { createCardsFromMistakes } from './flashcardMistakes';

async function setup() {
  const repos = createInMemoryRepositories();
  const conversation = await repos.conversations.create({
    agentId: 'agent-1', mode: 'text', status: 'analyzed', title: 'Podróże', startedAt: '2026-01-05T09:00:00.000Z',
    endedAt: '2026-01-05T09:20:00.000Z', durationSec: 1200, userComment: null, lessonPlanId: null,
  });
  const mistakes = [
    ...SAMPLE_ENGLISH_ANALYSIS.mistakes,
    { original: 'I have been to Paris last year!', correction: 'dup', explanation: '' },
    { original: 'She don’t like it', correction: 'She doesn’t like it', explanation: '' },
  ];
  await repos.feedback.create({
    conversationId: conversation.id, original: { ...SAMPLE_ENGLISH_ANALYSIS, mistakes }, edited: null,
    userComment: null, decisions: {}, model: 'm',
  });
  return { repos, conversationId: conversation.id };
}

describe('createCardsFromMistakes', () => {
  it('creates proposed, de-duplicated cards from feedback mistakes', async () => {
    const { repos, conversationId } = await setup();
    const result = await createCardsFromMistakes(repos, conversationId);
    expect(result.created.map((c) => c.front)).toEqual(['Popraw: I have been to Paris last year', 'Popraw: She don’t like it']);
    expect(result.skipped).toEqual([1]);
    expect(result.created[0]).toMatchObject({
      status: 'proposed',
      type: 'basic',
      sourceConversationId: conversationId,
      tags: ['mistake', 'Grammar', 'Present-Perfect-vs-Past-Simple'],
    });
    expect(result.created[0]?.back).toContain('I went to Paris last year');

    // Running again creates nothing new.
    const again = await createCardsFromMistakes(repos, conversationId);
    expect(again.created).toHaveLength(0);
    expect(again.skipped).toEqual([0, 1, 2]);
  });

  it('fails clearly without feedback', async () => {
    const repos = createInMemoryRepositories();
    await expect(createCardsFromMistakes(repos, 'missing')).rejects.toMatchObject({ code: 'not_found' });
  });
});
