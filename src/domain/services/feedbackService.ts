import type { Repositories } from '../repositories';
import type {
  Conversation,
  Flashcard,
  Goal,
  Id,
  LessonPlan,
  MemoryItem,
  SessionAnalysis,
  SessionFeedback,
  SessionScores,
} from '../types';
import { DomainError, normalizeText } from './common';
import { createMemoryService } from './memoryService';
import { validateSessionAnalysis } from './sessionAnalysis';

/**
 * Feedback application service. The AI original (`feedback.original`) is never
 * modified; user edits go to `feedback.edited`. Suggestion decisions are keyed
 * by the index in the ORIGINAL lists ('memory:0', 'flashcard:2', 'goal:1');
 * when accepting, the edited version of the same index (if any) is applied to
 * the stored entity.
 */

export type SuggestionKind = 'memory' | 'flashcard' | 'goal';
export type SuggestionKey = `${SuggestionKind}:${number}`;

export interface NextLessonEdit {
  readonly focus?: string;
  readonly topics?: readonly string[];
  readonly notes?: string;
  readonly forcedTopics?: readonly string[];
}

export interface FeedbackView {
  readonly feedback: SessionFeedback;
  /** edited ?? original */
  readonly effective: SessionAnalysis;
  readonly lessonPlan: LessonPlan | null;
}

export type DecisionTarget =
  | { readonly kind: 'memory'; readonly entity: MemoryItem | null }
  | { readonly kind: 'flashcard'; readonly entity: Flashcard | null }
  | { readonly kind: 'goal'; readonly entity: Goal | null };

export interface FeedbackService {
  get(conversationId: Id): Promise<FeedbackView | null>;
  /** Replaces the edited analysis (validated). Syncs `nextLesson` into the pending lesson plan. */
  editAnalysis(conversationId: Id, edited: unknown): Promise<FeedbackView>;
  /** Drops user edits (back to the AI original). */
  revertEdits(conversationId: Id): Promise<FeedbackView>;
  updateScores(conversationId: Id, scores: SessionScores): Promise<FeedbackView>;
  setComment(conversationId: Id, comment: string | null): Promise<FeedbackView>;
  decide(conversationId: Id, key: SuggestionKey, decision: 'accepted' | 'rejected'): Promise<FeedbackView>;
  /** Accepts/rejects every still-pending suggestion. */
  decideAll(conversationId: Id, decision: 'accepted' | 'rejected'): Promise<FeedbackView>;
  editNextLesson(conversationId: Id, edit: NextLessonEdit): Promise<FeedbackView>;
  /** Forces topics into the agent's next lesson (creates a plan if none is pending). */
  forceTopics(agentId: Id, topics: readonly string[]): Promise<LessonPlan>;
  /** Entity behind a suggestion key (for the UI). */
  resolveSuggestion(conversationId: Id, key: SuggestionKey): Promise<DecisionTarget>;
}

function parseKey(key: string): { kind: SuggestionKind; index: number } {
  const match = /^(memory|flashcard|goal):(\d+)$/.exec(key);
  if (!match) throw new DomainError('validation', `Nieprawidłowy klucz sugestii: ${key}`);
  return { kind: match[1] as SuggestionKind, index: Number(match[2]) };
}

function uniqueTopics(topics: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const t of topics) {
    const value = t.trim();
    const key = normalizeText(value);
    if (!value || seen.has(key)) continue;
    seen.add(key);
    result.push(value);
  }
  return result;
}

export function createFeedbackService(repos: Repositories): FeedbackService {
  const memoryService = createMemoryService(repos);

  async function load(conversationId: Id): Promise<{ feedback: SessionFeedback; conversation: Conversation }> {
    const conversation = await repos.conversations.get(conversationId);
    if (!conversation) throw new DomainError('not_found', `Rozmowa ${conversationId} nie istnieje.`);
    const feedback = await repos.feedback.getByConversation(conversationId);
    if (!feedback) throw new DomainError('not_found', 'Ta rozmowa nie ma jeszcze feedbacku.');
    return { feedback, conversation };
  }

  /** Pending plan generated from this conversation (null once consumed/superseded). */
  async function planOf(conversation: Conversation): Promise<LessonPlan | null> {
    const plan = await repos.lessonPlans.getPending(conversation.agentId);
    return plan && plan.sourceConversationId === conversation.id ? plan : null;
  }

  async function view(feedback: SessionFeedback, conversation: Conversation): Promise<FeedbackView> {
    return { feedback, effective: feedback.edited ?? feedback.original, lessonPlan: await planOf(conversation) };
  }

  async function saveEdited(feedback: SessionFeedback, conversation: Conversation, edited: SessionAnalysis): Promise<FeedbackView> {
    const updated = await repos.feedback.update(feedback.id, { edited });
    const plan = await planOf(conversation);
    if (plan) {
      await repos.lessonPlans.update(plan.id, {
        focus: edited.nextLesson.focus,
        topics: [...edited.nextLesson.topics],
        notes: edited.nextLesson.notes,
      });
    }
    return view(updated, conversation);
  }

  async function resolve(feedback: SessionFeedback, conversation: Conversation, key: string): Promise<DecisionTarget> {
    const { kind, index } = parseKey(key);
    const original = feedback.original;
    if (kind === 'memory') {
      const proposal = original.memoryUpdates[index];
      if (!proposal) throw new DomainError('not_found', `Brak sugestii ${key}.`);
      const items = await repos.memory.list({});
      const entity =
        items.find((m) => m.conversationId === conversation.id && m.source === 'ai' && m.content === proposal.content) ?? null;
      return { kind, entity };
    }
    if (kind === 'flashcard') {
      const proposal = original.flashcards[index];
      if (!proposal) throw new DomainError('not_found', `Brak sugestii ${key}.`);
      const cards = await repos.flashcards.list();
      const entity = cards.find((c) => c.sourceConversationId === conversation.id && c.front === proposal.front) ?? null;
      return { kind, entity };
    }
    const title = original.goals[index];
    if (title === undefined) throw new DomainError('not_found', `Brak sugestii ${key}.`);
    const goals = (await repos.goals.list()).filter(
      (g) => g.source === 'ai' && g.agentId === conversation.agentId && g.title === title,
    );
    const entity = goals.filter((g) => g.status === 'proposed').pop() ?? goals.pop() ?? null;
    return { kind, entity };
  }

  async function applyDecision(
    feedback: SessionFeedback,
    conversation: Conversation,
    key: string,
    decision: 'accepted' | 'rejected',
  ): Promise<void> {
    const target = await resolve(feedback, conversation, key);
    const { index } = parseKey(key);
    const edited = feedback.edited;
    if (target.kind === 'memory' && target.entity) {
      if (decision === 'rejected') {
        await memoryService.reject(target.entity.id);
      } else {
        const e = edited?.memoryUpdates[index];
        await memoryService.approve(
          target.entity.id,
          e ? { content: e.content, kind: e.kind, scope: e.scope, agentId: e.scope === 'agent' ? conversation.agentId : null, importance: e.importance } : {},
        );
      }
    } else if (target.kind === 'flashcard' && target.entity) {
      const e = edited?.flashcards[index];
      await repos.flashcards.update(
        target.entity.id,
        decision === 'rejected'
          ? { status: 'rejected' }
          : { status: 'active', ...(e ? { front: e.front, back: e.back, type: e.type, tags: [...e.tags] } : {}) },
      );
    } else if (target.kind === 'goal' && target.entity) {
      const e = edited?.goals[index];
      await repos.goals.update(
        target.entity.id,
        decision === 'rejected' ? { status: 'archived' } : { status: 'active', ...(e ? { title: e } : {}) },
      );
    }
  }

  return {
    async get(conversationId) {
      const conversation = await repos.conversations.get(conversationId);
      const feedback = await repos.feedback.getByConversation(conversationId);
      if (!conversation || !feedback) return null;
      return view(feedback, conversation);
    },

    async editAnalysis(conversationId, edited) {
      const { feedback, conversation } = await load(conversationId);
      const validated = validateSessionAnalysis(edited);
      if (!validated.ok) throw new DomainError('validation', validated.problems.join('; '));
      return saveEdited(feedback, conversation, validated.analysis);
    },

    async revertEdits(conversationId) {
      const { feedback, conversation } = await load(conversationId);
      const updated = await repos.feedback.update(feedback.id, { edited: null });
      const plan = await planOf(conversation);
      if (plan) {
        const n = feedback.original.nextLesson;
        await repos.lessonPlans.update(plan.id, { focus: n.focus, topics: [...n.topics], notes: n.notes });
      }
      return view(updated, conversation);
    },

    async updateScores(conversationId, scores) {
      const { feedback, conversation } = await load(conversationId);
      const base = feedback.edited ?? feedback.original;
      const validated = validateSessionAnalysis({ ...base, scores });
      if (!validated.ok) throw new DomainError('validation', validated.problems.join('; '));
      return saveEdited(feedback, conversation, validated.analysis);
    },

    async setComment(conversationId, comment) {
      const { feedback, conversation } = await load(conversationId);
      const updated = await repos.feedback.update(feedback.id, { userComment: comment?.trim() ? comment.trim() : null });
      return view(updated, conversation);
    },

    async decide(conversationId, key, decision) {
      const { feedback, conversation } = await load(conversationId);
      await applyDecision(feedback, conversation, key, decision);
      const updated = await repos.feedback.update(feedback.id, { decisions: { ...feedback.decisions, [key]: decision } });
      return view(updated, conversation);
    },

    async decideAll(conversationId, decision) {
      const { feedback, conversation } = await load(conversationId);
      const decisions = { ...feedback.decisions };
      for (const [key, value] of Object.entries(feedback.decisions)) {
        if (value !== 'pending') continue;
        await applyDecision(feedback, conversation, key, decision);
        decisions[key] = decision;
      }
      const updated = await repos.feedback.update(feedback.id, { decisions });
      return view(updated, conversation);
    },

    async editNextLesson(conversationId, edit) {
      const { feedback, conversation } = await load(conversationId);
      const base = feedback.edited ?? feedback.original;
      const nextLesson = {
        focus: edit.focus?.trim() || base.nextLesson.focus,
        topics: edit.topics ? uniqueTopics(edit.topics) : [...base.nextLesson.topics],
        notes: edit.notes ?? base.nextLesson.notes,
      };
      const result = await saveEdited(feedback, conversation, { ...base, nextLesson });
      if (edit.forcedTopics) {
        const plan = await planOf(conversation);
        if (plan) await repos.lessonPlans.update(plan.id, { forcedTopics: uniqueTopics(edit.forcedTopics) });
      }
      return view(result.feedback, conversation);
    },

    async forceTopics(agentId, topics) {
      const agent = await repos.agents.get(agentId);
      if (!agent) throw new DomainError('not_found', `Agent ${agentId} nie istnieje.`);
      const plan = await repos.lessonPlans.getPending(agentId);
      if (plan) return repos.lessonPlans.update(plan.id, { forcedTopics: uniqueTopics([...plan.forcedTopics, ...topics]) });
      const forced = uniqueTopics(topics);
      return repos.lessonPlans.create({
        agentId,
        sourceConversationId: null,
        focus: `Powtórka: ${forced.join(', ')}`,
        topics: [],
        forcedTopics: forced,
        notes: '',
        consumedAt: null,
      });
    },

    async resolveSuggestion(conversationId, key) {
      const { feedback, conversation } = await load(conversationId);
      return resolve(feedback, conversation, key);
    },
  };
}
