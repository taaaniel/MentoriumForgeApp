import type { ChatMessage } from '../../ai/types';
import type { Repositories } from '../repositories';
import type { Agent, Conversation, Id, LessonPlan, MemoryItem, Message, SessionAnalysis } from '../types';
import { normalizeText } from './common';
import { pickNextTopics } from './knowledgeService';

/**
 * Context Builder — assembles the system prompt and the message window sent to
 * the LLM for an agent. Sections have priorities; when the token budget is
 * exceeded, items of the lowest-priority section are dropped first (the last,
 * least important item of a section goes first). Agent instructions are
 * required and never dropped. History is a window of the last K complete
 * messages (never the full unbounded history); older sessions are represented
 * only by their summaries.
 *
 * The returned `inspection` powers the Context Inspector UI.
 */

export type ContextSectionId =
  | 'agent-instructions'
  | 'skills'
  | 'forced-topics'
  | 'lesson-plan'
  | 'pinned-memory'
  | 'repeated-mistakes'
  | 'knowledge-level'
  | 'goals'
  | 'user-feedback'
  | 'previous-summaries'
  | 'agent-memory'
  | 'global-memory';

interface SectionSpec {
  readonly title: string;
  readonly priority: number;
  readonly required: boolean;
}

/** Higher priority = kept longer. */
export const CONTEXT_SECTIONS: Readonly<Record<ContextSectionId, SectionSpec>> = {
  'agent-instructions': { title: 'Instrukcje agenta', priority: 100, required: true },
  skills: { title: 'Aktywne skille', priority: 90, required: false },
  'forced-topics': { title: 'Tematy do powtórki', priority: 85, required: false },
  'lesson-plan': { title: 'Plan lekcji', priority: 84, required: false },
  'pinned-memory': { title: 'Przypięta pamięć', priority: 80, required: false },
  'repeated-mistakes': { title: 'Powtarzające się błędy', priority: 75, required: false },
  'knowledge-level': { title: 'Poziom wiedzy', priority: 70, required: false },
  goals: { title: 'Cele', priority: 65, required: false },
  'user-feedback': { title: 'Uwagi użytkownika', priority: 55, required: false },
  'previous-summaries': { title: 'Poprzednie sesje', priority: 50, required: false },
  'agent-memory': { title: 'Pamięć agenta', priority: 45, required: false },
  'global-memory': { title: 'Pamięć globalna', priority: 35, required: false },
};

const SECTION_ORDER: readonly ContextSectionId[] = [
  'agent-instructions',
  'skills',
  'lesson-plan',
  'forced-topics',
  'pinned-memory',
  'repeated-mistakes',
  'knowledge-level',
  'goals',
  'previous-summaries',
  'user-feedback',
  'agent-memory',
  'global-memory',
];

export interface ContextItem {
  /** Stable key within the section, e.g. memory id or 'plan:focus'. */
  readonly key: string;
  readonly text: string;
  /** Referenced entity (memory item, feedback, plan…), if any. */
  readonly refId: Id | null;
  readonly tokens: number;
}

export interface ContextSectionInspection {
  readonly id: ContextSectionId;
  readonly title: string;
  readonly priority: number;
  readonly required: boolean;
  readonly items: readonly ContextItem[];
  readonly dropped: readonly ContextItem[];
  /** Estimated tokens of the included part (header + items). */
  readonly tokens: number;
}

export interface ContextHistoryInspection {
  /** Messages actually sent. */
  readonly included: number;
  /** Older complete messages outside the window of K. */
  readonly droppedByWindow: number;
  /** Messages inside the window dropped because of the history budget. */
  readonly droppedByBudget: number;
  /** Failed / cancelled / pending messages never sent. */
  readonly skippedIncomplete: number;
  readonly tokens: number;
}

export interface ContextInspection {
  readonly agentId: Id;
  readonly conversationId: Id | null;
  readonly lessonPlanId: Id | null;
  readonly budgetTokens: number;
  readonly systemTokens: number;
  readonly totalTokens: number;
  /** True when even required sections + minimal history exceed the budget. */
  readonly overBudget: boolean;
  readonly sections: readonly ContextSectionInspection[];
  readonly history: ContextHistoryInspection;
  readonly droppedItems: number;
}

export interface BuiltContext {
  readonly systemPrompt: string;
  readonly messages: ChatMessage[];
  readonly inspection: ContextInspection;
}

export type TokenEstimator = (text: string) => number;

/** ~4 characters per token; good enough for budgeting across providers. */
export const estimateTokensByChars: TokenEstimator = (text) => Math.ceil(text.length / 4);

export interface ContextBuilderOptions {
  /** Total budget for system prompt + history (default 6000). */
  readonly budgetTokens?: number;
  /** K — max number of recent messages from the current conversation (default 20). */
  readonly historyWindow?: number;
  /** Share of the budget the history may use (default 0.5). */
  readonly historyBudgetRatio?: number;
  /** N — previous session summaries (default 3). */
  readonly summariesLimit?: number;
  /** Max items per memory-like section before budgeting (default 25). */
  readonly maxItemsPerSection?: number;
  readonly estimateTokens?: TokenEstimator;
}

export interface BuildContextInput {
  readonly agent: Agent;
  /** Current conversation (null when previewing context before starting). */
  readonly conversation?: Conversation | null;
  /** Messages of the current conversation, oldest first (any status). */
  readonly history?: readonly Message[];
  /**
   * Lesson plan driving the session. `undefined` → the agent's pending plan;
   * `null` → no plan.
   */
  readonly lessonPlan?: LessonPlan | null;
  /** Extra user turn appended after history (not persisted), e.g. "start the session". */
  readonly trailingUserInstruction?: string;
}

interface DraftSection {
  readonly id: ContextSectionId;
  items: ContextItem[];
  dropped: ContextItem[];
}

function effectiveAnalysis(f: { original: SessionAnalysis; edited: SessionAnalysis | null }): SessionAnalysis {
  return f.edited ?? f.original;
}

function words(text: string): Set<string> {
  return new Set(
    normalizeText(text)
      .split(' ')
      .filter((w) => w.length > 3),
  );
}

function byImportance(a: MemoryItem, b: MemoryItem): number {
  return b.importance - a.importance || b.updatedAt.localeCompare(a.updatedAt);
}

export async function buildContext(
  repos: Repositories,
  input: BuildContextInput,
  options: ContextBuilderOptions = {},
): Promise<BuiltContext> {
  const estimate = options.estimateTokens ?? estimateTokensByChars;
  const budget = options.budgetTokens ?? 6000;
  const windowSize = options.historyWindow ?? 20;
  const historyBudget = Math.floor(budget * (options.historyBudgetRatio ?? 0.5));
  const summariesLimit = options.summariesLimit ?? 3;
  const maxItems = options.maxItemsPerSection ?? 25;
  const { agent } = input;
  const conversation = input.conversation ?? null;

  const lessonPlan =
    input.lessonPlan === undefined ? await repos.lessonPlans.getPending(agent.id) : input.lessonPlan;

  const dueTopics = pickNextTopics(await repos.knowledge.listTopics(), new Date(), { limit: 3, dueOnly: true });

  const item = (key: string, text: string, refId: Id | null = null): ContextItem => ({
    key,
    text,
    refId,
    tokens: estimate(text) + 1,
  });

  /* ── memory ── */
  const activeMemory = (await repos.memory.list({ statuses: ['active'] })).filter(
    (m) =>
      (m.scope === 'agent' && m.agentId === agent.id) ||
      (m.scope === 'global' && agent.useGlobalMemory) ||
      (m.scope === 'conversation' && conversation !== null && m.conversationId === conversation.id),
  );
  const pinned = activeMemory.filter((m) => m.pinned).sort(byImportance);
  const unpinned = activeMemory.filter((m) => !m.pinned);
  const mistakes = unpinned
    .filter((m) => m.kind === 'mistake')
    .sort((a, b) => b.occurrences - a.occurrences || byImportance(a, b));
  const knowledge = unpinned.filter((m) => m.kind === 'knowledge').sort(byImportance);
  const memoryGoals = unpinned.filter((m) => m.kind === 'goal').sort(byImportance);
  const otherKinds = unpinned.filter((m) => m.kind !== 'mistake' && m.kind !== 'knowledge' && m.kind !== 'goal');
  const agentMemory = otherKinds.filter((m) => m.scope !== 'global').sort(byImportance);

  const relevanceWords = words(
    [agent.name, agent.description, ...agent.goals, lessonPlan?.focus ?? '', ...(lessonPlan?.topics ?? [])].join(' '),
  );
  const relevance = (m: MemoryItem): number => {
    let overlap = 0;
    for (const w of words(m.content)) if (relevanceWords.has(w)) overlap += 1;
    return m.importance * 2 + overlap;
  };
  const globalMemory = otherKinds
    .filter((m) => m.scope === 'global')
    .sort((a, b) => relevance(b) - relevance(a) || byImportance(a, b));

  /* ── skills ── */
  const skills = [];
  for (const id of agent.skillIds) {
    const skill = await repos.skills.get(id);
    if (skill && skill.isActive) skills.push(skill);
  }

  /* ── goals ── */
  const goalEntities = (await repos.goals.list()).filter(
    (g) => g.status === 'active' && (g.agentId === agent.id || (g.agentId === null && agent.useGlobalMemory)),
  );

  /* ── previous sessions ── */
  const recentFeedback = (await repos.feedback.listRecent({ agentId: agent.id, limit: summariesLimit + 1 }))
    .filter((f) => f.conversationId !== conversation?.id)
    .slice(0, summariesLimit);

  const summaryItems: ContextItem[] = [];
  const feedbackItems: ContextItem[] = [];
  for (const f of recentFeedback) {
    const a = effectiveAnalysis(f);
    const date = f.createdAt.slice(0, 10);
    const mistakeText = a.mistakes
      .slice(0, 3)
      .map((m) => `"${m.original}" → "${m.correction}"`)
      .join('; ');
    summaryItems.push(
      item(`summary:${f.id}`, `${date}: ${a.summary}${mistakeText ? ` Błędy: ${mistakeText}.` : ''}`, f.id),
    );
    if (f.userComment) feedbackItems.push(item(`feedback-comment:${f.id}`, `(${date}) ${f.userComment}`, f.id));
    const conv = await repos.conversations.get(f.conversationId);
    if (conv?.userComment) feedbackItems.push(item(`conversation-comment:${conv.id}`, `(${date}) ${conv.userComment}`, conv.id));
  }
  if (conversation?.userComment) {
    feedbackItems.unshift(item(`conversation-comment:${conversation.id}`, `(bieżąca sesja) ${conversation.userComment}`, conversation.id));
  }
  for (const m of input.history ?? []) {
    if (m.userComment) {
      const excerpt = m.content.length > 80 ? `${m.content.slice(0, 80)}…` : m.content;
      feedbackItems.unshift(item(`message-comment:${m.id}`, `Do wiadomości "${excerpt}": ${m.userComment}`, m.id));
    }
  }

  /* ── sections ── */
  const instructionText = [
    agent.instructions.trim(),
    `Agent: ${agent.name}. Język rozmowy: ${agent.language}. Długość sesji: ok. ${agent.sessionMinutes} min.`,
    agent.gradingRules.trim() ? `Zasady oceniania:\n${agent.gradingRules.trim()}` : '',
    'Kontekst poniżej przygotowała aplikacja z pamięci użytkownika — korzystaj z niego, ale nie cytuj go dosłownie.',
  ]
    .filter((part) => part !== '')
    .join('\n\n');

  const drafts: Record<ContextSectionId, DraftSection> = {
    'agent-instructions': { id: 'agent-instructions', items: [item('instructions', instructionText, agent.id)], dropped: [] },
    skills: { id: 'skills', items: skills.map((s) => item(`skill:${s.slug}`, `### ${s.name}\n${s.instructions.trim()}`, s.id)), dropped: [] },
    'lesson-plan': {
      id: 'lesson-plan',
      items: lessonPlan
        ? [
            item('plan:focus', `Focus: ${lessonPlan.focus}`, lessonPlan.id),
            ...(lessonPlan.topics.length > 0 ? [item('plan:topics', `Tematy: ${lessonPlan.topics.join(', ')}`, lessonPlan.id)] : []),
            ...(lessonPlan.notes.trim() ? [item('plan:notes', `Notatki: ${lessonPlan.notes.trim()}`, lessonPlan.id)] : []),
          ]
        : [],
      dropped: [],
    },
    'forced-topics': {
      id: 'forced-topics',
      items: (lessonPlan?.forcedTopics ?? []).map((t, i) => item(`forced:${i}`, t, lessonPlan?.id ?? null)),
      dropped: [],
    },
    'pinned-memory': { id: 'pinned-memory', items: pinned.slice(0, maxItems).map((m) => item(m.id, m.content, m.id)), dropped: [] },
    'repeated-mistakes': {
      id: 'repeated-mistakes',
      items: mistakes.slice(0, maxItems).map((m) => item(m.id, m.occurrences > 1 ? `${m.content} (×${m.occurrences})` : m.content, m.id)),
      dropped: [],
    },
    'knowledge-level': {
      id: 'knowledge-level',
      items: [
        ...(agent.difficulty.trim() ? [item('difficulty', `Deklarowany poziom: ${agent.difficulty}`, agent.id)] : []),
        ...knowledge.slice(0, maxItems).map((m) => item(m.id, m.content, m.id)),
        ...dueTopics.map((t) => item(`topic:${t.id}`, `Do powtórki: ${t.path.join(' > ')} (opanowanie ${t.mastery}%)`, t.id)),
      ],
      dropped: [],
    },
    goals: {
      id: 'goals',
      items: [
        ...agent.goals.map((g, i) => item(`agent-goal:${i}`, g, agent.id)),
        ...goalEntities.map((g) => item(g.id, g.description ? `${g.title} — ${g.description}` : g.title, g.id)),
        ...memoryGoals.map((m) => item(m.id, m.content, m.id)),
      ].slice(0, maxItems),
      dropped: [],
    },
    'previous-summaries': { id: 'previous-summaries', items: summaryItems, dropped: [] },
    'user-feedback': { id: 'user-feedback', items: feedbackItems.slice(0, maxItems), dropped: [] },
    'agent-memory': { id: 'agent-memory', items: agentMemory.slice(0, maxItems).map((m) => item(m.id, m.content, m.id)), dropped: [] },
    'global-memory': { id: 'global-memory', items: globalMemory.slice(0, maxItems).map((m) => item(m.id, m.content, m.id)), dropped: [] },
  };

  /* ── history window ── */
  const allHistory = input.history ?? [];
  const sendable = allHistory.filter(
    (m) => (m.role === 'user' || m.role === 'assistant') && m.status === 'complete' && m.content.trim() !== '',
  );
  const skippedIncomplete = allHistory.length - sendable.length;
  let windowed = sendable.slice(-windowSize);
  const droppedByWindow = sendable.length - windowed.length;
  let droppedByBudget = 0;
  const historyTokensOf = (list: readonly Message[]): number => list.reduce((sum, m) => sum + estimate(m.content) + 4, 0);
  while (windowed.length > 1 && historyTokensOf(windowed) > historyBudget) {
    windowed = windowed.slice(1);
    droppedByBudget += 1;
  }
  const trailing = input.trailingUserInstruction?.trim() ?? '';
  const historyTokens = historyTokensOf(windowed) + (trailing ? estimate(trailing) + 4 : 0);

  /* ── budget: drop lowest-priority items first ── */
  const sectionTokens = (d: DraftSection): number =>
    d.items.length === 0 ? 0 : estimate(`## ${CONTEXT_SECTIONS[d.id].title}`) + 2 + d.items.reduce((s, i) => s + i.tokens, 0);
  const systemBudget = budget - historyTokens;
  const totalSystem = (): number => SECTION_ORDER.reduce((s, id) => s + sectionTokens(drafts[id]), 0);
  const byPriorityAsc = [...SECTION_ORDER].sort((a, b) => CONTEXT_SECTIONS[a].priority - CONTEXT_SECTIONS[b].priority);
  let overBudget = false;
  while (totalSystem() > systemBudget) {
    const victim = byPriorityAsc.find((id) => !CONTEXT_SECTIONS[id].required && drafts[id].items.length > 0);
    if (!victim) {
      overBudget = true;
      break;
    }
    const removed = drafts[victim].items.pop();
    if (removed) drafts[victim].dropped.unshift(removed);
  }

  /* ── render ── */
  const parts: string[] = [];
  for (const id of SECTION_ORDER) {
    const d = drafts[id];
    if (d.items.length === 0) continue;
    if (id === 'agent-instructions') {
      parts.push(d.items[0].text);
      continue;
    }
    const block = id === 'skills' ? d.items.map((i) => i.text).join('\n\n') : d.items.map((i) => `- ${i.text}`).join('\n');
    parts.push(`## ${CONTEXT_SECTIONS[id].title}\n${block}`);
  }
  const systemPrompt = parts.join('\n\n');

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    ...windowed.map((m): ChatMessage => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content })),
  ];
  if (trailing) messages.push({ role: 'user', content: trailing });

  const systemTokens = estimate(systemPrompt);
  const sections: ContextSectionInspection[] = SECTION_ORDER.map((id) => ({
    id,
    title: CONTEXT_SECTIONS[id].title,
    priority: CONTEXT_SECTIONS[id].priority,
    required: CONTEXT_SECTIONS[id].required,
    items: drafts[id].items,
    dropped: drafts[id].dropped,
    tokens: sectionTokens(drafts[id]),
  }));

  return {
    systemPrompt,
    messages,
    inspection: {
      agentId: agent.id,
      conversationId: conversation?.id ?? null,
      lessonPlanId: lessonPlan?.id ?? null,
      budgetTokens: budget,
      systemTokens,
      totalTokens: systemTokens + historyTokens,
      overBudget,
      sections,
      history: {
        included: windowed.length,
        droppedByWindow,
        droppedByBudget,
        skippedIncomplete,
        tokens: historyTokens,
      },
      droppedItems: sections.reduce((s, sec) => s + sec.dropped.length, 0),
    },
  };
}
