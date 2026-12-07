import { AiError } from '../../ai/types';
import { createInMemoryRepositories, createScriptedLlmProvider, fixedResolveProvider, SAMPLE_ENGLISH_ANALYSIS } from '../testing';
import { createConversationService } from './conversationService';
import { createMemoryService } from './memoryService';
import { ensureDefaults } from './seed';
import { analyzeConversation, extractJsonObject, parseSessionAnalysis } from './sessionAnalysis';

const json = JSON.stringify(SAMPLE_ENGLISH_ANALYSIS);

describe('extractJsonObject / parseSessionAnalysis', () => {
  it('handles code fences, leading prose and braces inside strings', () => {
    expect(extractJsonObject('```json\n{"a":1}\n```').ok).toBe(true);
    const prose = extractJsonObject('Oto analiza: {"a":"x } y","b":{"c":2}} dzięki!');
    expect(prose).toEqual({ ok: true, value: { a: 'x } y', b: { c: 2 } } });
    expect(extractJsonObject('no json here').ok).toBe(false);
    expect(extractJsonObject('{"a": 1').ok).toBe(false);
  });

  it('validates, applies defaults and clamps values', () => {
    const parsed = parseSessionAnalysis(
      JSON.stringify({
        summary: 'S',
        nextLesson: { focus: 'F' },
        scores: { overall: 140, details: { g: -5 } },
        memoryUpdates: [{ kind: 'fact', content: 'x', importance: 9 }],
      }),
    );
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.analysis.scores.overall).toBe(100);
    expect(parsed.analysis.scores.details.g).toBe(0);
    expect(parsed.analysis.memoryUpdates[0]).toEqual({ kind: 'fact', scope: 'agent', content: 'x', importance: 5 });
    expect(parsed.analysis.mistakes).toEqual([]);
  });

  it('reports schema problems', () => {
    const parsed = parseSessionAnalysis('{"summary": ""}');
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.problems.join(' ')).toContain('nextLesson');
  });
});

async function endedConversation() {
  const repos = createInMemoryRepositories();
  const llm = createScriptedLlmProvider();
  const resolveProvider = fixedResolveProvider(llm);
  const service = createConversationService({ repos, resolveProvider });
  const { agents } = await ensureDefaults(repos);
  const agent = agents[0];
  llm.push('Hi!', 'Correct: I went…');
  const { conversation } = await service.start(agent.id);
  await service.sendUserMessage(conversation.id, 'I have been to Paris last year');
  await service.end(conversation.id);
  return { repos, llm, resolveProvider, agent, conversationId: conversation.id };
}

describe('analyzeConversation', () => {
  it('repairs invalid JSON with one retry', async () => {
    const { repos, llm, resolveProvider, conversationId } = await endedConversation();
    llm.push('Oto analiza: {"summary": "brak reszty"}', `\`\`\`json\n${json}\n\`\`\``);
    const result = await analyzeConversation({ repos, resolveProvider }, conversationId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.repaired).toBe(true);
    const repairRequest = llm.requests[llm.requests.length - 1];
    expect(repairRequest.responseFormat).toBe('json');
    expect(repairRequest.messages[repairRequest.messages.length - 2].role).toBe('assistant');
    expect(repairRequest.messages[repairRequest.messages.length - 1].content).toContain('nextLesson');
  });

  it('keeps the conversation ended and writes nothing when analysis fails', async () => {
    const { repos, llm, resolveProvider, conversationId } = await endedConversation();
    llm.push('nope', 'still nope');
    const invalid = await analyzeConversation({ repos, resolveProvider }, conversationId);
    expect(invalid).toMatchObject({ ok: false, code: 'invalid_json', raw: 'still nope' });

    llm.push(new AiError('rate_limited', 'Limit zapytań'));
    const llmError = await analyzeConversation({ repos, resolveProvider }, conversationId);
    expect(llmError).toMatchObject({ ok: false, code: 'llm_error', message: 'Limit zapytań' });

    expect((await repos.conversations.get(conversationId))?.status).toBe('ended');
    expect(await repos.feedback.getByConversation(conversationId)).toBeNull();
    expect(await repos.memory.list()).toHaveLength(0);
    expect(await repos.flashcards.list()).toHaveLength(0);
    expect(await repos.messages.listByConversation(conversationId)).toHaveLength(3);

    llm.push(json);
    expect((await analyzeConversation({ repos, resolveProvider }, conversationId)).ok).toBe(true);
  });

  it('dedupes flashcards, merges known mistakes and never touches locked items', async () => {
    const { repos, llm, resolveProvider, agent, conversationId } = await endedConversation();
    const memory = createMemoryService(repos);
    const known = await memory.add({
      scope: 'agent',
      agentId: agent.id,
      kind: 'mistake',
      content: 'Present Perfect z określeniem czasu przeszłego (last year)',
    });
    const locked = await memory.add({ scope: 'agent', agentId: agent.id, kind: 'mistake', content: 'Brak przedimka a/an', locked: true });
    const deck = (await repos.flashcards.listDecks())[0];
    await repos.flashcards.create({
      deckId: deck.id,
      type: 'basic',
      front: 'it turns out that',
      back: 'okazuje się',
      tags: [],
      status: 'active',
      sourceConversationId: null,
    });

    llm.push(JSON.stringify({ ...SAMPLE_ENGLISH_ANALYSIS, repeatedMistakes: ['brak przedimka a/an'] }));
    const result = await analyzeConversation({ repos, resolveProvider }, conversationId);
    if (!result.ok) throw new Error(result.message);
    expect(result.skipped.flashcards).toEqual([1]);
    expect(result.proposals.flashcards).toHaveLength(1);
    expect(result.skipped.memory).toEqual([0]);
    expect(result.feedback.decisions['memory:0']).toBeUndefined();
    expect(result.mergedMistakeIds).toEqual([known.id]);
    expect((await repos.memory.get(known.id))?.occurrences).toBe(2);
    expect((await repos.memory.get(locked.id))?.occurrences).toBe(1);
  });

  it('refuses active or empty conversations', async () => {
    const repos = createInMemoryRepositories();
    const llm = createScriptedLlmProvider(['Hi']);
    const resolveProvider = fixedResolveProvider(llm);
    const { agents } = await ensureDefaults(repos);
    const service = createConversationService({ repos, resolveProvider });
    const { conversation } = await service.start(agents[0].id);
    await expect(analyzeConversation({ repos, resolveProvider }, conversation.id)).rejects.toThrow('Zakończ');
    await service.end(conversation.id);
    expect(await analyzeConversation({ repos, resolveProvider }, conversation.id)).toMatchObject({ ok: false, code: 'empty_conversation' });
  });
});
