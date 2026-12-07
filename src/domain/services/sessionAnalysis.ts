import { z } from 'zod';

import { AiError, type ChatMessage } from '../../ai/types';
import { buildAnalysisMessages, buildRepairMessages } from '../prompts/sessionAnalysis';
import type { Repositories } from '../repositories';
import type {
  Flashcard,
  Goal,
  Id,
  LessonPlan,
  MemoryItem,
  SessionAnalysis,
  SessionFeedback,
  SuggestionDecision,
} from '../types';
import { BUILT_IN_SKILLS } from '../templates/skills';
import { clamp, DomainError, errorMessage, normalizeText } from './common';
import type { ResolveProvider } from './llm';
import { createKnowledgeService } from './knowledgeService';
import { createMemoryService } from './memoryService';
import { getOrCreateDefaultDeck } from './seed';
import { parseSkillMarkdown } from './skillParser';

/* ───────────────────────────── Schema ───────────────────────────── */

const memoryKinds = ['fact', 'mistake', 'knowledge', 'goal', 'preference', 'instruction'] as const;
const flashcardTypes = ['basic', 'reversed', 'cloze', 'code'] as const;
const text = z.string().trim();
const textList = z.array(z.string()).default([]);

/** Zod v4 schema matching `SessionAnalysis` (lenient defaults for optional lists). */
export const sessionAnalysisSchema = z.object({
  summary: text.min(1),
  strengths: textList,
  mistakes: z
    .array(
      z.object({
        original: text.min(1),
        correction: text.min(1),
        explanation: text.default(''),
        topic: text.optional(),
      }),
    )
    .default([]),
  repeatedMistakes: textList,
  knowledgeGaps: textList,
  recommendations: textList,
  flashcards: z
    .array(
      z.object({
        front: text.min(1),
        back: text.min(1),
        type: z.enum(flashcardTypes).default('basic'),
        tags: textList,
      }),
    )
    .default([]),
  goals: textList,
  memoryUpdates: z
    .array(
      z.object({
        kind: z.enum(memoryKinds),
        scope: z.enum(['agent', 'global']).default('agent'),
        content: text.min(1),
        importance: z.number().default(3),
      }),
    )
    .default([]),
  nextLesson: z.object({
    focus: text.min(1),
    topics: textList,
    notes: text.default(''),
  }),
  scores: z.object({
    overall: z.number(),
    details: z.record(z.string(), z.number()).default({}),
  }),
});

export type SessionAnalysisInput = z.input<typeof sessionAnalysisSchema>;

const cleanList = (list: readonly string[]): string[] => list.map((s) => s.trim()).filter((s) => s !== '');
const score = (n: number): number => Math.round(clamp(n, 0, 100));

/** Validates + normalises (clamps scores/importance, drops empty strings). */
export function validateSessionAnalysis(
  value: unknown,
): { ok: true; analysis: SessionAnalysis } | { ok: false; problems: string[] } {
  const parsed = sessionAnalysisSchema.safeParse(value);
  if (!parsed.success) {
    return {
      ok: false,
      problems: parsed.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`),
    };
  }
  const a = parsed.data;
  const details: Record<string, number> = {};
  for (const [k, v] of Object.entries(a.scores.details)) details[k] = score(v);
  return {
    ok: true,
    analysis: {
      summary: a.summary,
      strengths: cleanList(a.strengths),
      mistakes: a.mistakes.map((m) => ({
        original: m.original,
        correction: m.correction,
        explanation: m.explanation,
        ...(m.topic ? { topic: m.topic } : {}),
      })),
      repeatedMistakes: cleanList(a.repeatedMistakes),
      knowledgeGaps: cleanList(a.knowledgeGaps),
      recommendations: cleanList(a.recommendations),
      flashcards: a.flashcards.map((f) => ({ front: f.front, back: f.back, type: f.type, tags: cleanList(f.tags) })),
      goals: cleanList(a.goals),
      memoryUpdates: a.memoryUpdates.map((m) => ({
        kind: m.kind,
        scope: m.scope,
        content: m.content,
        importance: Math.round(clamp(m.importance, 1, 5)),
      })),
      nextLesson: { focus: a.nextLesson.focus, topics: cleanList(a.nextLesson.topics), notes: a.nextLesson.notes },
      scores: { overall: score(a.scores.overall), details },
    },
  };
}

/* ───────────────────────────── JSON extraction ───────────────────────────── */

/**
 * Extracts the first balanced JSON object from model output: strips code
 * fences, skips leading prose, respects strings/escapes.
 */
export function extractJsonObject(raw: string): { ok: true; value: unknown } | { ok: false; problem: string } {
  const fenced = /```(?:json|JSON)?\s*\n?([\s\S]*?)```/.exec(raw);
  const candidates = fenced ? [fenced[1], raw] : [raw];
  let lastProblem = 'Brak obiektu JSON w odpowiedzi.';
  for (const source of candidates) {
    let start = source.indexOf('{');
    while (start !== -1) {
      let depth = 0;
      let inString = false;
      let escaped = false;
      let end = -1;
      for (let i = start; i < source.length; i += 1) {
        const ch = source[i];
        if (inString) {
          if (escaped) escaped = false;
          else if (ch === '\\') escaped = true;
          else if (ch === '"') inString = false;
          continue;
        }
        if (ch === '"') inString = true;
        else if (ch === '{') depth += 1;
        else if (ch === '}') {
          depth -= 1;
          if (depth === 0) {
            end = i;
            break;
          }
        }
      }
      if (end === -1) {
        lastProblem = 'Niezamknięty obiekt JSON (odpowiedź ucięta?).';
        break;
      }
      try {
        return { ok: true, value: JSON.parse(source.slice(start, end + 1)) };
      } catch (error) {
        lastProblem = `Niepoprawny JSON: ${errorMessage(error)}`;
        start = source.indexOf('{', start + 1);
      }
    }
  }
  return { ok: false, problem: lastProblem };
}

/** extract + validate in one step. */
export function parseSessionAnalysis(raw: string): { ok: true; analysis: SessionAnalysis } | { ok: false; problems: string[] } {
  const extracted = extractJsonObject(raw);
  if (!extracted.ok) return { ok: false, problems: [extracted.problem] };
  return validateSessionAnalysis(extracted.value);
}

/* ───────────────────────────── Service ───────────────────────────── */

export interface AnalysisDeps {
  readonly repos: Repositories;
  readonly resolveProvider: ResolveProvider;
}

export interface AnalyzeOptions {
  readonly signal?: AbortSignal;
}

export type AnalysisErrorCode = 'llm_error' | 'cancelled' | 'invalid_json' | 'empty_conversation';

export interface AnalysisFailure {
  readonly ok: false;
  readonly code: AnalysisErrorCode;
  readonly message: string;
  readonly problems: readonly string[];
  /** Last raw model output (for "show raw response" in the UI). */
  readonly raw: string | null;
}

export interface AnalysisSuccess {
  readonly ok: true;
  readonly feedback: SessionFeedback;
  readonly lessonPlan: LessonPlan;
  readonly proposals: {
    readonly memory: readonly MemoryItem[];
    readonly flashcards: readonly Flashcard[];
    readonly goals: readonly Goal[];
  };
  /** Existing active mistakes whose occurrences were incremented. */
  readonly mergedMistakeIds: readonly Id[];
  /** Suggestion indexes not stored because they duplicate existing entities. */
  readonly skipped: { readonly memory: readonly number[]; readonly flashcards: readonly number[]; readonly goals: readonly number[] };
  /** True when the first answer was invalid and the repair retry succeeded. */
  readonly repaired: boolean;
}

export type AnalysisResult = AnalysisSuccess | AnalysisFailure;

async function analysisSkillInstructions(repos: Repositories): Promise<string> {
  const stored = await repos.skills.getBySlug('session-analysis');
  if (stored?.isActive) return stored.instructions;
  const parsed = parseSkillMarkdown(BUILT_IN_SKILLS['session-analysis']);
  return parsed.ok ? parsed.skill.instructions : '';
}

/**
 * Analyses an ended conversation and stores feedback + proposals. On any LLM
 * or validation failure nothing is written and the conversation stays 'ended'
 * (the user can retry later).
 */
export async function analyzeConversation(
  deps: AnalysisDeps,
  conversationId: Id,
  options: AnalyzeOptions = {},
): Promise<AnalysisResult> {
  const { repos } = deps;
  const conversation = await repos.conversations.get(conversationId);
  if (!conversation) throw new DomainError('not_found', `Rozmowa ${conversationId} nie istnieje.`);
  if (conversation.status !== 'ended') {
    throw new DomainError(
      'invalid_state',
      conversation.status === 'active' ? 'Zakończ rozmowę przed analizą.' : 'Rozmowa została już przeanalizowana.',
    );
  }
  const agent = await repos.agents.get(conversation.agentId);
  if (!agent) throw new DomainError('not_found', `Agent ${conversation.agentId} nie istnieje.`);

  const messages = await repos.messages.listByConversation(conversationId);
  if (!messages.some((m) => m.role === 'user' && m.status === 'complete')) {
    return { ok: false, code: 'empty_conversation', message: 'Brak wypowiedzi użytkownika do analizy.', problems: [], raw: null };
  }

  const activeMemory = (await repos.memory.list({ statuses: ['active'] })).filter(
    (m) => m.scope === 'global' || m.agentId === agent.id,
  );
  const existingCards = await repos.flashcards.list({ statuses: ['proposed', 'active', 'suspended'] });
  const prompt = buildAnalysisMessages({
    skillInstructions: await analysisSkillInstructions(repos),
    agent,
    conversation,
    messages,
    knownMistakes: activeMemory.filter((m) => m.kind === 'mistake'),
    memory: activeMemory.filter((m) => m.kind !== 'mistake'),
    existingFlashcards: existingCards,
  });

  /* ── call LLM (+ one repair retry) ── */
  const { provider, model, params } = await deps.resolveProvider(agent);
  const call = async (msgs: readonly ChatMessage[]): Promise<{ content: string; model: string }> =>
    provider.chat({
      model,
      messages: msgs,
      temperature: Math.min(params.temperature ?? 0.2, 0.3),
      maxTokens: Math.max(params.maxTokens ?? 0, 2500),
      topP: params.topP,
      responseFormat: provider.capabilities.jsonMode ? 'json' : 'text',
      signal: options.signal,
    });

  const failLlm = (error: unknown, raw: string | null): AnalysisFailure => {
    const cancelled = options.signal?.aborted || (error instanceof AiError && error.code === 'cancelled');
    return {
      ok: false,
      code: cancelled ? 'cancelled' : 'llm_error',
      message: cancelled ? 'Anulowano analizę.' : errorMessage(error),
      problems: [],
      raw,
    };
  };

  let first: { content: string; model: string };
  try {
    first = await call(prompt);
  } catch (error) {
    return failLlm(error, null);
  }
  let analysis: SessionAnalysis;
  let usedModel = first.model || model;
  let repaired = false;
  const firstParse = parseSessionAnalysis(first.content);
  if (firstParse.ok) {
    analysis = firstParse.analysis;
  } else {
    let second: { content: string; model: string };
    try {
      second = await call(buildRepairMessages(prompt, first.content, firstParse.problems));
    } catch (error) {
      return failLlm(error, first.content);
    }
    const secondParse = parseSessionAnalysis(second.content);
    if (!secondParse.ok) {
      return {
        ok: false,
        code: 'invalid_json',
        message: 'Model zwrócił niepoprawną analizę (również po próbie naprawy).',
        problems: secondParse.problems,
        raw: second.content,
      };
    }
    analysis = secondParse.analysis;
    usedModel = second.model || model;
    repaired = true;
  }

  /* ── persist ── */
  const feedback = await repos.feedback.create({
    conversationId,
    original: analysis,
    edited: null,
    userComment: null,
    decisions: {},
    model: usedModel,
  });
  const decisions: Record<string, SuggestionDecision> = {};
  const memoryService = createMemoryService(repos);
  const mergedMistakeIds: Id[] = [];
  const skipped = { memory: [] as number[], flashcards: [] as number[], goals: [] as number[] };

  const mergeMistake = async (content: string, scope: 'agent' | 'global'): Promise<boolean> => {
    const existing = await memoryService.findEqualActiveMistake(content, scope, scope === 'global' ? null : agent.id);
    if (!existing) return false;
    if (!mergedMistakeIds.includes(existing.id) && (await memoryService.recordAiMistakeOccurrence(existing.id))) {
      mergedMistakeIds.push(existing.id);
    }
    return true;
  };

  const memoryKeys = new Set(activeMemory.map((m) => normalizeText(m.content)));
  const proposedMemory: MemoryItem[] = [];
  for (const [i, update] of analysis.memoryUpdates.entries()) {
    if (update.kind === 'mistake' && (await mergeMistake(update.content, update.scope))) {
      skipped.memory.push(i);
      continue;
    }
    const key = normalizeText(update.content);
    if (memoryKeys.has(key)) {
      skipped.memory.push(i);
      continue;
    }
    memoryKeys.add(key);
    proposedMemory.push(
      await repos.memory.create({
        scope: update.scope,
        agentId: update.scope === 'agent' ? agent.id : null,
        conversationId,
        kind: update.kind,
        content: update.content,
        importance: update.importance,
        pinned: false,
        locked: false,
        status: 'proposed',
        source: 'ai',
        occurrences: 1,
      }),
    );
    decisions[`memory:${i}`] = 'pending';
  }
  for (const repeated of analysis.repeatedMistakes) await mergeMistake(repeated, 'agent');

  const deck = await getOrCreateDefaultDeck(repos);
  const cardKeys = new Set(existingCards.map((c) => normalizeText(c.front)));
  const proposedCards: Flashcard[] = [];
  for (const [i, card] of analysis.flashcards.entries()) {
    const key = normalizeText(card.front);
    if (!key || cardKeys.has(key)) {
      skipped.flashcards.push(i);
      continue;
    }
    cardKeys.add(key);
    proposedCards.push(
      await repos.flashcards.create({
        deckId: deck.id,
        type: card.type,
        front: card.front,
        back: card.back,
        tags: [...card.tags],
        status: 'proposed',
        sourceConversationId: conversationId,
      }),
    );
    decisions[`flashcard:${i}`] = 'pending';
  }

  const goalKeys = new Set(
    (await repos.goals.list()).filter((g) => g.status !== 'archived').map((g) => normalizeText(g.title)),
  );
  const proposedGoals: Goal[] = [];
  for (const [i, title] of analysis.goals.entries()) {
    const key = normalizeText(title);
    if (!key || goalKeys.has(key)) {
      skipped.goals.push(i);
      continue;
    }
    goalKeys.add(key);
    proposedGoals.push(
      await repos.goals.create({
        title,
        description: '',
        horizon: 'short',
        status: 'proposed',
        source: 'ai',
        agentId: agent.id,
        dueDate: null,
      }),
    );
    decisions[`goal:${i}`] = 'pending';
  }

  // A newer plan supersedes an older pending one; user-forced topics carry over.
  const previousPlan = await repos.lessonPlans.getPending(agent.id);
  if (previousPlan) await repos.lessonPlans.update(previousPlan.id, { consumedAt: feedback.createdAt });
  const lessonPlan = await repos.lessonPlans.create({
    agentId: agent.id,
    sourceConversationId: conversationId,
    focus: analysis.nextLesson.focus,
    topics: [...analysis.nextLesson.topics],
    forcedTopics: [...(previousPlan?.forcedTopics ?? [])],
    notes: analysis.nextLesson.notes,
    consumedAt: null,
  });

  const storedFeedback = await repos.feedback.update(feedback.id, { decisions });
  await repos.conversations.update(conversationId, { status: 'analyzed' });
  // The knowledge map is derived data: a failure here must never fail the analysis.
  try {
    await createKnowledgeService(repos).applyAnalysis(conversationId);
  } catch {
    /* ignored — the map can be rebuilt from stored feedback */
  }

  return {
    ok: true,
    feedback: storedFeedback,
    lessonPlan,
    proposals: { memory: proposedMemory, flashcards: proposedCards, goals: proposedGoals },
    mergedMistakeIds,
    skipped,
    repaired,
  };
}
