import { act, renderHook, waitFor } from '@testing-library/react-native';

import { AiError } from '@/ai';
import { ensureDefaults } from '@/domain';
import { createScriptedLlmProvider, SAMPLE_ENGLISH_ANALYSIS } from '@/domain/testing';

import { useFeedback } from '../feedback/useFeedback';
import { createTestServices, createTestWrapper } from './testing/testServices';
import { useConversation } from './useConversation';
import { useStartConversation } from './useStartConversation';

jest.mock('../feedback/shareMarkdown', () => ({ shareMarkdownFile: jest.fn(async () => 'file:///cache/note.md') }));

/** Core learning loop through the screen hooks: start → send → end → analyze → accept. */
describe('learning loop through hooks', () => {
  it('starts, chats, ends, analyses and accepts a suggestion', async () => {
    const llm = createScriptedLlmProvider();
    const { services, repos } = createTestServices(llm);
    const seed = await ensureDefaults(repos);
    const coach = seed.agents.find((a) => a.templateId === 'english-coach');
    if (!coach) throw new Error('no coach');
    const wrapper = createTestWrapper(services);

    // start
    llm.push('Hi! Where did you travel recently?');
    const start = await renderHook(() => useStartConversation(coach.id), { wrapper });
    await waitFor(() => expect(start.result.current.phase.kind).toBe('done'));
    const phase = start.result.current.phase;
    if (phase.kind !== 'done') throw new Error('not started');
    const conversationId = phase.conversationId;

    // send
    const chat = await renderHook(() => useConversation(conversationId), { wrapper });
    await waitFor(() => expect(chat.result.current.state.status).toBe('ready'));
    expect(chat.result.current.messages.map((m) => m.content)).toEqual(['Hi! Where did you travel recently?']);
    llm.push('Nice! ✅ Correct: I went to Paris last year.');
    let stored = false;
    await act(async () => {
      stored = await chat.result.current.send('I have been to Paris last year');
    });
    expect(stored).toBe(true);
    expect(chat.result.current.messages.map((m) => `${m.role}:${m.status}`)).toEqual([
      'assistant:complete',
      'user:complete',
      'assistant:complete',
    ]);

    // end
    let ended = false;
    await act(async () => {
      ended = await chat.result.current.end(420);
    });
    expect(ended).toBe(true);
    expect((await repos.conversations.get(conversationId))?.durationSec).toBe(420);

    // analyze (automatic on open) + accept a suggestion
    llm.push(JSON.stringify(SAMPLE_ENGLISH_ANALYSIS));
    const fb = await renderHook(() => useFeedback(conversationId), { wrapper });
    await waitFor(() => expect(fb.result.current.phase.kind).toBe('ready'));
    await act(async () => {
      await fb.result.current.decide('memory:0', 'accepted');
    });
    const ready = fb.result.current.phase;
    if (ready.kind !== 'ready') throw new Error('feedback not ready');
    expect(ready.view.feedback.decisions['memory:0']).toBe('accepted');
    const memory = await repos.memory.list({ statuses: ['active'] });
    expect(memory.some((m) => m.content === SAMPLE_ENGLISH_ANALYSIS.memoryUpdates[0].content)).toBe(true);

    // export goes through the (mocked) share helper
    let exported = false;
    await act(async () => {
      exported = await fb.result.current.exportMarkdown();
    });
    expect(exported).toBe(true);
  });

  it('reports a failed reply as a retryable message and retries it', async () => {
    const llm = createScriptedLlmProvider();
    const { services, repos } = createTestServices(llm);
    const seed = await ensureDefaults(repos);
    const coach = seed.agents[0];
    const wrapper = createTestWrapper(services);
    llm.push('Hello!');
    const { conversation } = await services.conversations.start(coach.id);

    const chat = await renderHook(() => useConversation(conversation.id), { wrapper });
    await waitFor(() => expect(chat.result.current.state.status).toBe('ready'));
    llm.push(new AiError('network', 'Brak sieci'));
    await act(async () => {
      await chat.result.current.send('Hi');
    });
    const failed = chat.result.current.messages.at(-1);
    expect(failed).toMatchObject({ role: 'assistant', status: 'failed', error: 'Brak sieci' });

    llm.push('Back online!');
    await act(async () => {
      await chat.result.current.retry(failed?.id ?? '');
    });
    expect(chat.result.current.messages.at(-1)).toMatchObject({ status: 'complete', content: 'Back online!' });
  });

  it('keeps the conversation ended when analysis fails and allows retry', async () => {
    const llm = createScriptedLlmProvider();
    const { services, repos } = createTestServices(llm);
    const seed = await ensureDefaults(repos);
    const wrapper = createTestWrapper(services);
    llm.push('Hello!', 'Great.');
    const { conversation } = await services.conversations.start(seed.agents[0].id);
    await services.conversations.sendUserMessage(conversation.id, 'Hi there');
    await services.conversations.end(conversation.id);

    llm.push(new AiError('server', 'Błąd serwera'));
    const fb = await renderHook(() => useFeedback(conversation.id), { wrapper });
    await waitFor(() => expect(fb.result.current.phase.kind).toBe('failed'));
    expect((await repos.conversations.get(conversation.id))?.status).toBe('ended');

    llm.push(JSON.stringify(SAMPLE_ENGLISH_ANALYSIS));
    await act(async () => {
      await fb.result.current.analyze();
    });
    expect(fb.result.current.phase.kind).toBe('ready');
  });

  it('asks to configure a provider when none is set', async () => {
    const { services, repos } = createTestServices();
    const seed = await ensureDefaults(repos);
    const wrapper = createTestWrapper({
      ...services,
      resolveProvider: async () => {
        throw new AiError('not_configured', 'Nie skonfigurowano dostawcy AI.');
      },
    });
    const start = await renderHook(() => useStartConversation(seed.agents[0].id), { wrapper });
    await waitFor(() => expect(start.result.current.phase.kind).toBe('not_configured'));
    expect(await repos.conversations.list()).toHaveLength(0);
  });
});
