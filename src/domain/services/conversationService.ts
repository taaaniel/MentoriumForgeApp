import { AiError } from '../../ai/types';
import { OPENING_INSTRUCTION } from '../prompts/conversation';
import type { Repositories } from '../repositories';
import type { Agent, Conversation, ConversationMode, Id, LessonPlan, Message } from '../types';
import { DomainError, errorMessage, isAbortError, systemClock, toLocalDay, type Clock } from './common';
import { buildContext, type BuiltContext, type ContextBuilderOptions, type ContextInspection } from './contextBuilder';
import { getLessonPlanById, linkAbort, type ResolveProvider } from './llm';

/**
 * Conversation application service. Every message is persisted immediately:
 * the user message is stored before the LLM is called, the assistant reply is
 * stored as 'pending' and then updated to 'complete' / 'failed' / 'cancelled'.
 * LLM failures never throw away history — they are returned as a failed
 * assistant message that can be retried.
 */

export interface ConversationServiceDeps {
  readonly repos: Repositories;
  readonly resolveProvider: ResolveProvider;
  readonly clock?: Clock;
  readonly contextOptions?: ContextBuilderOptions;
}

export interface StartConversationOptions {
  readonly mode?: ConversationMode;
  readonly title?: string;
  readonly signal?: AbortSignal;
}

export interface SendOptions {
  readonly signal?: AbortSignal;
}

export interface StartResult {
  readonly conversation: Conversation;
  /** Opening assistant message (status may be 'failed' / 'cancelled' — retry it). */
  readonly opening: Message;
  readonly lessonPlan: LessonPlan | null;
  readonly inspection: ContextInspection | null;
}

export interface TurnResult {
  readonly userMessage: Message | null;
  readonly assistantMessage: Message;
  readonly inspection: ContextInspection | null;
}

export interface ResumeResult {
  readonly conversation: Conversation;
  readonly messages: readonly Message[];
}

export type CommentTarget = { readonly messageId: Id; readonly conversationId: Id } | { readonly conversationId: Id };

export interface EndOptions {
  /** Active speaking/typing seconds measured by the UI; default: wall-clock duration. */
  readonly activeSeconds?: number;
}

export interface ConversationService {
  start(agentId: Id, options?: StartConversationOptions): Promise<StartResult>;
  resumeActive(agentId: Id): Promise<ResumeResult | null>;
  sendUserMessage(conversationId: Id, text: string, options?: SendOptions): Promise<TurnResult>;
  retry(conversationId: Id, messageId: Id, options?: SendOptions): Promise<TurnResult>;
  /** Aborts the in-flight reply of the conversation (if any). */
  cancel(conversationId: Id): boolean;
  addComment(target: CommentTarget, comment: string | null): Promise<void>;
  end(conversationId: Id, options?: EndOptions): Promise<Conversation>;
  /** Context that would be sent now (Context Inspector). */
  inspectContext(conversationId: Id): Promise<BuiltContext>;
  /** Context preview before starting (uses the pending lesson plan). */
  previewContext(agentId: Id): Promise<BuiltContext>;
}

export function createConversationService(deps: ConversationServiceDeps): ConversationService {
  const { repos, resolveProvider, contextOptions } = deps;
  const clock = deps.clock ?? systemClock;
  const inFlight = new Map<Id, AbortController>();
  /** Plans consumed in this process (fallback while the port lacks `get(id)`). */
  const planCache = new Map<Id, LessonPlan>();

  async function requireAgent(agentId: Id): Promise<Agent> {
    const agent = await repos.agents.get(agentId);
    if (!agent) throw new DomainError('not_found', `Agent ${agentId} nie istnieje.`);
    return agent;
  }

  async function requireConversation(conversationId: Id): Promise<Conversation> {
    const conversation = await repos.conversations.get(conversationId);
    if (!conversation) throw new DomainError('not_found', `Rozmowa ${conversationId} nie istnieje.`);
    return conversation;
  }

  async function planFor(conversation: Conversation): Promise<LessonPlan | null> {
    if (!conversation.lessonPlanId) return null;
    return planCache.get(conversation.lessonPlanId) ?? (await getLessonPlanById(repos, conversation.lessonPlanId));
  }

  /** Generates the reply for `pending`, using all messages before it as history. */
  async function generate(
    conversation: Conversation,
    agent: Agent,
    pending: Message,
    signal: AbortSignal | undefined,
  ): Promise<{ message: Message; inspection: ContextInspection | null }> {
    const all = await repos.messages.listByConversation(conversation.id);
    const index = all.findIndex((m) => m.id === pending.id);
    const history = index >= 0 ? all.slice(0, index) : all.filter((m) => m.id !== pending.id);
    const hasUserTurn = history.some((m) => m.role === 'user' && m.status === 'complete');

    const controller = linkAbort(signal);
    inFlight.get(conversation.id)?.abort();
    inFlight.set(conversation.id, controller);
    let inspection: ContextInspection | null = null;
    try {
      const context = await buildContext(
        repos,
        {
          agent,
          conversation,
          history,
          lessonPlan: await planFor(conversation),
          trailingUserInstruction: hasUserTurn ? undefined : OPENING_INSTRUCTION,
        },
        contextOptions,
      );
      inspection = context.inspection;
      if (controller.signal.aborted) throw new AiError('cancelled', 'Anulowano odpowiedź');
      const { provider, model, params } = await resolveProvider(agent);
      const response = await provider.chat({
        model,
        messages: context.messages,
        temperature: params.temperature,
        maxTokens: params.maxTokens,
        topP: params.topP,
        responseFormat: 'text',
        signal: controller.signal,
      });
      const content = response.content.trim();
      if (!content) throw new AiError('invalid_response', 'Model zwrócił pustą odpowiedź.');
      const message = await repos.messages.update(pending.id, { content, status: 'complete', error: null });
      return { message, inspection };
    } catch (error) {
      const cancelledNow = isAbortError(error, controller.signal);
      const message = await repos.messages.update(pending.id, {
        status: cancelledNow ? 'cancelled' : 'failed',
        error: cancelledNow ? 'Anulowano' : errorMessage(error),
      });
      return { message, inspection };
    } finally {
      if (inFlight.get(conversation.id) === controller) inFlight.delete(conversation.id);
    }
  }

  async function appendPending(conversationId: Id): Promise<Message> {
    return repos.messages.append({
      conversationId,
      role: 'assistant',
      content: '',
      status: 'pending',
      error: null,
      userComment: null,
    });
  }

  return {
    async start(agentId, options = {}) {
      const agent = await requireAgent(agentId);
      if (agent.archivedAt) throw new DomainError('invalid_state', 'Agent jest zarchiwizowany.');
      const now = clock();
      let plan = await repos.lessonPlans.getPending(agent.id);
      if (plan) {
        plan = await repos.lessonPlans.update(plan.id, { consumedAt: now.toISOString() });
        planCache.set(plan.id, plan);
      }
      const conversation = await repos.conversations.create({
        agentId: agent.id,
        mode: options.mode ?? 'text',
        status: 'active',
        title: options.title?.trim() || (plan ? plan.focus : `${agent.name} — ${toLocalDay(now)}`),
        startedAt: now.toISOString(),
        endedAt: null,
        durationSec: 0,
        userComment: null,
        lessonPlanId: plan?.id ?? null,
      });
      const pending = await appendPending(conversation.id);
      const { message, inspection } = await generate(conversation, agent, pending, options.signal);
      return { conversation, opening: message, lessonPlan: plan, inspection };
    },

    async resumeActive(agentId) {
      const conversation = await repos.conversations.findActive(agentId);
      if (!conversation) return null;
      const messages = await repos.messages.listByConversation(conversation.id);
      // A 'pending' reply left over from a killed app can never complete.
      const fixed = await Promise.all(
        messages.map((m) =>
          m.status === 'pending' && !inFlight.has(conversation.id)
            ? repos.messages.update(m.id, { status: 'failed', error: 'Przerwano (aplikacja została zamknięta).' })
            : Promise.resolve(m),
        ),
      );
      return { conversation, messages: fixed };
    },

    async sendUserMessage(conversationId, text, options = {}) {
      const content = text.trim();
      if (!content) throw new DomainError('validation', 'Wiadomość jest pusta.');
      const conversation = await requireConversation(conversationId);
      if (conversation.status !== 'active') throw new DomainError('invalid_state', 'Rozmowa jest zakończona.');
      const agent = await requireAgent(conversation.agentId);
      const userMessage = await repos.messages.append({
        conversationId,
        role: 'user',
        content,
        status: 'complete',
        error: null,
        userComment: null,
      });
      const pending = await appendPending(conversationId);
      const { message, inspection } = await generate(conversation, agent, pending, options.signal);
      return { userMessage, assistantMessage: message, inspection };
    },

    async retry(conversationId, messageId, options = {}) {
      const conversation = await requireConversation(conversationId);
      if (conversation.status !== 'active') throw new DomainError('invalid_state', 'Rozmowa jest zakończona.');
      const messages = await repos.messages.listByConversation(conversationId);
      const target = messages.find((m) => m.id === messageId);
      if (!target) throw new DomainError('not_found', `Wiadomość ${messageId} nie istnieje.`);
      if (target.role !== 'assistant' || (target.status !== 'failed' && target.status !== 'cancelled')) {
        throw new DomainError('invalid_state', 'Ponowić można tylko nieudaną lub anulowaną odpowiedź.');
      }
      const agent = await requireAgent(conversation.agentId);
      const pending = await repos.messages.update(messageId, { status: 'pending', error: null, content: '' });
      const { message, inspection } = await generate(conversation, agent, pending, options.signal);
      return { userMessage: null, assistantMessage: message, inspection };
    },

    cancel(conversationId) {
      const controller = inFlight.get(conversationId);
      if (!controller) return false;
      controller.abort();
      return true;
    },

    async addComment(target, comment) {
      const value = comment?.trim() ? comment.trim() : null;
      if ('messageId' in target) {
        const messages = await repos.messages.listByConversation(target.conversationId);
        if (!messages.some((m) => m.id === target.messageId)) {
          throw new DomainError('not_found', `Wiadomość ${target.messageId} nie istnieje.`);
        }
        await repos.messages.update(target.messageId, { userComment: value });
        return;
      }
      await requireConversation(target.conversationId);
      await repos.conversations.update(target.conversationId, { userComment: value });
    },

    async end(conversationId, options = {}) {
      const conversation = await requireConversation(conversationId);
      if (conversation.status !== 'active') return conversation;
      inFlight.get(conversationId)?.abort();
      const now = clock();
      const wallSeconds = Math.max(0, Math.round((now.getTime() - new Date(conversation.startedAt).getTime()) / 1000));
      const durationSec = Math.max(0, Math.round(options.activeSeconds ?? wallSeconds));
      const messages = await repos.messages.listByConversation(conversationId);
      for (const m of messages) {
        if (m.status === 'pending') await repos.messages.update(m.id, { status: 'cancelled', error: 'Sesja zakończona' });
      }
      const ended = await repos.conversations.update(conversationId, {
        status: 'ended',
        endedAt: now.toISOString(),
        durationSec,
      });
      await repos.activity.log({
        type: 'conversation',
        refId: conversationId,
        minutes: Math.round(durationSec / 60),
        day: toLocalDay(now),
      });
      return ended;
    },

    async inspectContext(conversationId) {
      const conversation = await requireConversation(conversationId);
      const agent = await requireAgent(conversation.agentId);
      const history = await repos.messages.listByConversation(conversationId);
      return buildContext(repos, { agent, conversation, history, lessonPlan: await planFor(conversation) }, contextOptions);
    },

    async previewContext(agentId) {
      const agent = await requireAgent(agentId);
      return buildContext(repos, { agent, conversation: null, history: [] }, contextOptions);
    },
  };
}
