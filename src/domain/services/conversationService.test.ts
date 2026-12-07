import { AiError } from '../../ai/types';
import { createInMemoryRepositories, createScriptedLlmProvider, fixedResolveProvider } from '../testing';
import { DomainError } from './common';
import { createConversationService } from './conversationService';
import { ensureDefaults } from './seed';

async function setup() {
  const repos = createInMemoryRepositories();
  const llm = createScriptedLlmProvider();
  const service = createConversationService({ repos, resolveProvider: fixedResolveProvider(llm) });
  const { agents } = await ensureDefaults(repos);
  const agent = agents.find((a) => a.templateId === 'frontend-interview');
  if (!agent) throw new Error('agent missing');
  return { repos, llm, service, agent };
}

describe('conversationService', () => {
  it('keeps the user message when the LLM fails and can retry', async () => {
    const { repos, llm, service, agent } = await setup();
    llm.push('Cześć! Pierwsze pytanie: jak działa event loop?');
    const { conversation } = await service.start(agent.id);

    llm.push(new AiError('network', 'Brak połączenia z siecią'));
    const failed = await service.sendUserMessage(conversation.id, 'Event loop obsługuje kolejki zadań. koniec odpowiedzi');
    expect(failed.userMessage?.status).toBe('complete');
    expect(failed.assistantMessage.status).toBe('failed');
    expect(failed.assistantMessage.error).toBe('Brak połączenia z siecią');

    const history = await repos.messages.listByConversation(conversation.id);
    expect(history.map((m) => m.content)).toContain('Event loop obsługuje kolejki zadań. koniec odpowiedzi');

    llm.push('Dobrze. Follow-up: czym różnią się microtaski od macrotasków?');
    const retried = await service.retry(conversation.id, failed.assistantMessage.id);
    expect(retried.assistantMessage.id).toBe(failed.assistantMessage.id);
    expect(retried.assistantMessage.status).toBe('complete');
    // The retry request contains the user answer exactly once and no failed content.
    const req = llm.requests[llm.requests.length - 1];
    expect(req.messages.filter((m) => m.content.startsWith('Event loop'))).toHaveLength(1);
  });

  it('marks the opening as failed (conversation kept) and retries it with the opening instruction', async () => {
    const { llm, service, agent } = await setup();
    llm.push(new AiError('unauthorized', 'Nieprawidłowy klucz API'));
    const { conversation, opening } = await service.start(agent.id);
    expect(conversation.status).toBe('active');
    expect(opening.status).toBe('failed');
    llm.push('Cześć!');
    const retried = await service.retry(conversation.id, opening.id);
    expect(retried.assistantMessage.content).toBe('Cześć!');
    expect(llm.requests[1].messages[llm.requests[1].messages.length - 1].content).toContain('[Aplikacja]');
  });

  it('cancels via AbortSignal and via cancel()', async () => {
    const { llm, service, agent } = await setup();
    llm.push('Hej');
    const { conversation } = await service.start(agent.id);

    llm.push({ hang: true });
    const controller = new AbortController();
    const pending = service.sendUserMessage(conversation.id, 'Odpowiedź', { signal: controller.signal });
    await new Promise((r) => setTimeout(r, 0));
    controller.abort();
    const result = await pending;
    expect(result.assistantMessage.status).toBe('cancelled');
    expect(result.userMessage?.status).toBe('complete');

    llm.push({ hang: true });
    const pending2 = service.sendUserMessage(conversation.id, 'Druga');
    await new Promise((r) => setTimeout(r, 0));
    expect(service.cancel(conversation.id)).toBe(true);
    expect((await pending2).assistantMessage.status).toBe('cancelled');
    expect(service.cancel(conversation.id)).toBe(false);
  });

  it('resumes the active conversation and refuses messages after end', async () => {
    const { repos, llm, service, agent } = await setup();
    llm.push('Hej');
    const { conversation } = await service.start(agent.id);
    const resumed = await service.resumeActive(agent.id);
    expect(resumed?.conversation.id).toBe(conversation.id);
    expect(resumed?.messages).toHaveLength(1);

    const ended = await service.end(conversation.id);
    expect(ended.endedAt).not.toBeNull();
    expect(await service.resumeActive(agent.id)).toBeNull();
    await expect(service.sendUserMessage(conversation.id, 'x')).rejects.toBeInstanceOf(DomainError);
    // idempotent end, single activity entry
    await service.end(conversation.id);
    expect(await repos.activity.listBetween('2000-01-01', '2100-01-01')).toHaveLength(1);
  });

  it('rejects empty messages and stores message comments', async () => {
    const { repos, llm, service, agent } = await setup();
    llm.push('Hej');
    const { conversation, opening } = await service.start(agent.id);
    await expect(service.sendUserMessage(conversation.id, '   ')).rejects.toBeInstanceOf(DomainError);
    await service.addComment({ conversationId: conversation.id, messageId: opening.id }, 'Za trudne');
    const [msg] = await repos.messages.listByConversation(conversation.id);
    expect(msg.userComment).toBe('Za trudne');
    const ctx = await service.inspectContext(conversation.id);
    expect(ctx.systemPrompt).toContain('Za trudne');
  });
});
