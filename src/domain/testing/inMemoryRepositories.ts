import type {
  ActivityRepository,
  AgentRepository,
  ConversationRepository,
  FeedbackRepository,
  FlashcardRepository,
  GoalRepository,
  HabitRepository,
  KnowledgeRepository,
  LessonPlanRepository,
  MemoryRepository,
  MessageRepository,
  ProfileRepository,
  ProviderRepository,
  Repositories,
  ReviewRepository,
  SkillRepository,
} from '../repositories';
import type {
  ActivityEntry,
  Agent,
  AiProviderConfig,
  AppSkill,
  Conversation,
  Deck,
  Flashcard,
  Goal,
  Habit,
  Id,
  KnowledgeRating,
  KnowledgeTopic,
  LessonPlan,
  MemoryItem,
  Message,
  Profile,
  ReviewItem,
  ReviewLogEntry,
  SessionFeedback,
  SrsSettings,
} from '../types';
import { DEFAULT_SRS_SETTINGS } from '../services/fsrsSettings';

/**
 * In-memory implementation of every repository port. Used by domain tests and
 * by Storybook fixtures. Ids and timestamps are deterministic when `idFactory`
 * and `clock` are injected (defaults: `id-1`, `id-2`… and a clock stepping one
 * second per call from 2026-01-05T09:00:00Z).
 */

export interface InMemoryOptions {
  readonly idFactory?: () => string;
  readonly clock?: () => Date;
}

export function createSequentialIds(prefix = 'id'): () => string {
  let n = 0;
  return () => {
    n += 1;
    return `${prefix}-${n}`;
  };
}

/** Clock that returns `start`, then advances by `stepMs` on each call. */
export function createSteppingClock(start = '2026-01-05T09:00:00.000Z', stepMs = 1000): () => Date {
  let t = new Date(start).getTime();
  return () => {
    const now = new Date(t);
    t += stepMs;
    return now;
  };
}

export interface InMemoryRepositories extends Repositories {
  /** Raw tables for assertions in tests. */
  readonly tables: InMemoryTables;
}

export interface InMemoryTables {
  profile: Profile | null;
  providers: Map<Id, AiProviderConfig>;
  agents: Map<Id, Agent>;
  skills: Map<Id, AppSkill>;
  skillHistory: Map<Id, AppSkill[]>;
  conversations: Map<Id, Conversation>;
  messages: Map<Id, Message>;
  memory: Map<Id, MemoryItem>;
  feedback: Map<Id, SessionFeedback>;
  lessonPlans: Map<Id, LessonPlan>;
  decks: Map<Id, Deck>;
  flashcards: Map<Id, Flashcard>;
  reviewItems: Map<Id, ReviewItem>;
  reviewLogs: Map<Id, ReviewLogEntry>;
  srsSettings: SrsSettings | null;
  goals: Map<Id, Goal>;
  habits: Map<Id, Habit>;
  activity: Map<Id, ActivityEntry>;
  knowledgeTopics: Map<Id, KnowledgeTopic>;
  knowledgeRatings: Map<Id, KnowledgeRating>;
}

function notFound(entity: string, id: Id): Error {
  return new Error(`${entity} not found: ${id}`);
}

function must<T>(map: Map<Id, T>, entity: string, id: Id): T {
  const value = map.get(id);
  if (!value) throw notFound(entity, id);
  return value;
}

/** Insertion-ordered values (Map preserves insertion order). */
function values<T>(map: Map<Id, T>): T[] {
  return Array.from(map.values());
}

export function createInMemoryRepositories(options: InMemoryOptions = {}): InMemoryRepositories {
  const nextId = options.idFactory ?? createSequentialIds();
  const clock = options.clock ?? createSteppingClock();
  const now = (): string => clock().toISOString();

  const t: InMemoryTables = {
    profile: null,
    providers: new Map(),
    agents: new Map(),
    skills: new Map(),
    skillHistory: new Map(),
    conversations: new Map(),
    messages: new Map(),
    memory: new Map(),
    feedback: new Map(),
    lessonPlans: new Map(),
    decks: new Map(),
    flashcards: new Map(),
    reviewItems: new Map(),
    reviewLogs: new Map(),
    srsSettings: null,
    goals: new Map(),
    habits: new Map(),
    activity: new Map(),
    knowledgeTopics: new Map(),
    knowledgeRatings: new Map(),
  };

  const profile: ProfileRepository = {
    async get() {
      return t.profile;
    },
    async upsert(input) {
      const ts = now();
      t.profile = t.profile
        ? { ...t.profile, ...input, updatedAt: ts }
        : { ...input, id: nextId(), createdAt: ts, updatedAt: ts };
      return t.profile;
    },
    async update(patch) {
      if (!t.profile) throw notFound('Profile', 'singleton');
      t.profile = { ...t.profile, ...patch, updatedAt: now() };
      return t.profile;
    },
  };

  const providers: ProviderRepository = {
    async list() {
      return values(t.providers);
    },
    async get(id) {
      return t.providers.get(id) ?? null;
    },
    async getDefault() {
      return values(t.providers).find((p) => p.isDefault) ?? null;
    },
    async create(input) {
      const ts = now();
      const created: AiProviderConfig = { ...input, id: nextId(), createdAt: ts, updatedAt: ts };
      t.providers.set(created.id, created);
      return created;
    },
    async update(id, patch) {
      const updated = { ...must(t.providers, 'Provider', id), ...patch, updatedAt: now() };
      t.providers.set(id, updated);
      return updated;
    },
    async setDefault(id) {
      must(t.providers, 'Provider', id);
      for (const p of values(t.providers)) t.providers.set(p.id, { ...p, isDefault: p.id === id });
    },
    async delete(id) {
      t.providers.delete(id);
    },
  };

  const agents: AgentRepository = {
    async list(opts) {
      return values(t.agents).filter((a) => opts?.includeArchived || a.archivedAt === null);
    },
    async get(id) {
      return t.agents.get(id) ?? null;
    },
    async create(input) {
      const ts = now();
      const created: Agent = { ...input, id: nextId(), createdAt: ts, updatedAt: ts };
      t.agents.set(created.id, created);
      return created;
    },
    async update(id, patch) {
      const updated = { ...must(t.agents, 'Agent', id), ...patch, updatedAt: now() };
      t.agents.set(id, updated);
      return updated;
    },
    async archive(id) {
      const a = must(t.agents, 'Agent', id);
      t.agents.set(id, { ...a, archivedAt: now() });
    },
    async delete(id) {
      t.agents.delete(id);
      for (const m of values(t.memory)) if (m.scope === 'agent' && m.agentId === id) t.memory.delete(m.id);
    },
  };

  const skills: SkillRepository = {
    async list(opts) {
      return values(t.skills).filter((s) => !opts?.activeOnly || s.isActive);
    },
    async get(id) {
      return t.skills.get(id) ?? null;
    },
    async getBySlug(slug) {
      return values(t.skills).find((s) => s.slug === slug) ?? null;
    },
    async create(input) {
      const ts = now();
      const created: AppSkill = { ...input, id: nextId(), createdAt: ts, updatedAt: ts };
      t.skills.set(created.id, created);
      return created;
    },
    async update(id, patch) {
      const prev = must(t.skills, 'Skill', id);
      t.skillHistory.set(id, [...(t.skillHistory.get(id) ?? []), prev]);
      const updated: AppSkill = { ...prev, ...patch, version: prev.version + 1, updatedAt: now() };
      t.skills.set(id, updated);
      return updated;
    },
    async history(id) {
      // Same contract as SQLite: current version first, then older ones, newest first.
      const current = t.skills.get(id);
      const older = [...(t.skillHistory.get(id) ?? [])].reverse();
      return current ? [current, ...older] : older;
    },
    async delete(id) {
      t.skills.delete(id);
      t.skillHistory.delete(id);
    },
  };

  const conversations: ConversationRepository = {
    async list(opts) {
      const list = values(t.conversations)
        .filter((c) => !opts?.agentId || c.agentId === opts.agentId)
        .reverse();
      return opts?.limit ? list.slice(0, opts.limit) : list;
    },
    async get(id) {
      return t.conversations.get(id) ?? null;
    },
    async findActive(agentId) {
      return (
        values(t.conversations)
          .filter((c) => c.agentId === agentId && c.status === 'active')
          .pop() ?? null
      );
    },
    async create(input) {
      const created: Conversation = { ...input, id: nextId() };
      t.conversations.set(created.id, created);
      return created;
    },
    async update(id, patch) {
      const updated = { ...must(t.conversations, 'Conversation', id), ...patch };
      t.conversations.set(id, updated);
      return updated;
    },
    async delete(id) {
      t.conversations.delete(id);
      for (const m of values(t.messages)) if (m.conversationId === id) t.messages.delete(m.id);
    },
  };

  const messages: MessageRepository = {
    async listByConversation(conversationId) {
      return values(t.messages).filter((m) => m.conversationId === conversationId);
    },
    async append(input) {
      const created: Message = { ...input, id: nextId(), createdAt: now() };
      t.messages.set(created.id, created);
      return created;
    },
    async update(id, patch) {
      const updated = { ...must(t.messages, 'Message', id), ...patch };
      t.messages.set(id, updated);
      return updated;
    },
  };

  const memory: MemoryRepository = {
    async list(query) {
      return values(t.memory).filter(
        (m) =>
          (query?.scope === undefined || m.scope === query.scope) &&
          (query?.agentId === undefined || m.agentId === query.agentId) &&
          (!query?.kinds || query.kinds.includes(m.kind)) &&
          (!query?.statuses || query.statuses.includes(m.status)),
      );
    },
    async get(id) {
      return t.memory.get(id) ?? null;
    },
    async create(input) {
      const ts = now();
      const created: MemoryItem = { ...input, id: nextId(), createdAt: ts, updatedAt: ts };
      t.memory.set(created.id, created);
      return created;
    },
    async update(id, patch) {
      const updated = { ...must(t.memory, 'Memory', id), ...patch, updatedAt: now() };
      t.memory.set(id, updated);
      return updated;
    },
    async delete(id) {
      t.memory.delete(id);
    },
  };

  const feedback: FeedbackRepository = {
    async getByConversation(conversationId) {
      return values(t.feedback).find((f) => f.conversationId === conversationId) ?? null;
    },
    async listRecent({ agentId, limit }) {
      return values(t.feedback)
        .filter((f) => !agentId || t.conversations.get(f.conversationId)?.agentId === agentId)
        .reverse()
        .slice(0, limit);
    },
    async create(input) {
      const ts = now();
      const created: SessionFeedback = { ...input, id: nextId(), createdAt: ts, updatedAt: ts };
      t.feedback.set(created.id, created);
      return created;
    },
    async update(id, patch) {
      const updated = { ...must(t.feedback, 'Feedback', id), ...patch, updatedAt: now() };
      t.feedback.set(id, updated);
      return updated;
    },
  };

  /** Includes `get(id)` beyond the port (see TODO(contract) in services/llm.ts). */
  const lessonPlans: LessonPlanRepository & { get(id: Id): Promise<LessonPlan | null>; list(): Promise<LessonPlan[]> } = {
    async get(id) {
      return t.lessonPlans.get(id) ?? null;
    },
    async list() {
      return values(t.lessonPlans);
    },
    async getPending(agentId) {
      return (
        values(t.lessonPlans)
          .filter((p) => p.agentId === agentId && p.consumedAt === null)
          .pop() ?? null
      );
    },
    async create(input) {
      const created: LessonPlan = { ...input, id: nextId(), createdAt: now() };
      t.lessonPlans.set(created.id, created);
      return created;
    },
    async update(id, patch) {
      const updated = { ...must(t.lessonPlans, 'LessonPlan', id), ...patch };
      t.lessonPlans.set(id, updated);
      return updated;
    },
  };

  const flashcards: FlashcardRepository = {
    async listDecks() {
      return values(t.decks);
    },
    async createDeck(input) {
      const created: Deck = { ...input, id: nextId(), createdAt: now() };
      t.decks.set(created.id, created);
      return created;
    },
    async list(opts) {
      return values(t.flashcards).filter(
        (c) => (!opts?.deckId || c.deckId === opts.deckId) && (!opts?.statuses || opts.statuses.includes(c.status)),
      );
    },
    async create(input) {
      const ts = now();
      const created: Flashcard = { ...input, codeLanguage: input.codeLanguage ?? null, id: nextId(), createdAt: ts, updatedAt: ts };
      t.flashcards.set(created.id, created);
      return created;
    },
    async update(id, patch) {
      const updated = { ...must(t.flashcards, 'Flashcard', id), ...patch, updatedAt: now() };
      t.flashcards.set(id, updated);
      return updated;
    },
    async delete(id) {
      deleteCardCascade(id);
    },
    async get(id) {
      return t.flashcards.get(id) ?? null;
    },
    async updateDeck(id, patch) {
      const updated = { ...must(t.decks, 'Deck', id), ...patch };
      t.decks.set(id, updated);
      return updated;
    },
    async deleteDeck(id) {
      const doomed = new Set<Id>([id]);
      let grew = true;
      while (grew) {
        grew = false;
        for (const d of values(t.decks)) {
          if (d.parentId && doomed.has(d.parentId) && !doomed.has(d.id)) {
            doomed.add(d.id);
            grew = true;
          }
        }
      }
      for (const c of values(t.flashcards)) if (doomed.has(c.deckId)) deleteCardCascade(c.id);
      for (const d of doomed) t.decks.delete(d);
    },
  };

  function deleteCardCascade(cardId: Id): void {
    t.flashcards.delete(cardId);
    for (const i of values(t.reviewItems)) if (i.flashcardId === cardId) t.reviewItems.delete(i.id);
    for (const l of values(t.reviewLogs)) if (l.flashcardId === cardId) t.reviewLogs.delete(l.id);
  }

  const reviews: ReviewRepository = {
    async listItems(opts) {
      return values(t.reviewItems).filter((i) => !opts?.flashcardIds || opts.flashcardIds.includes(i.flashcardId));
    },
    async getItem(id) {
      return t.reviewItems.get(id) ?? null;
    },
    async createItems(inputs) {
      const ts = now();
      return inputs.map((input) => {
        const created: ReviewItem = { ...input, id: nextId(), createdAt: ts, updatedAt: ts };
        t.reviewItems.set(created.id, created);
        return created;
      });
    },
    async deleteItems(ids) {
      for (const id of ids) t.reviewItems.delete(id);
    },
    async recordReview(itemId, schedule, logInput) {
      const item: ReviewItem = { ...must(t.reviewItems, 'ReviewItem', itemId), ...schedule, updatedAt: now() };
      t.reviewItems.set(itemId, item);
      const log: ReviewLogEntry = { ...logInput, id: nextId() };
      t.reviewLogs.set(log.id, log);
      return { item, log };
    },
    async revertReview(logId) {
      const log = must(t.reviewLogs, 'ReviewLog', logId);
      const item: ReviewItem = { ...must(t.reviewItems, 'ReviewItem', log.reviewItemId), ...log.prior, updatedAt: now() };
      t.reviewItems.set(item.id, item);
      t.reviewLogs.delete(logId);
      return item;
    },
    async listLogs(q) {
      return values(t.reviewLogs)
        .filter(
          (l) =>
            (q?.since === undefined || l.reviewedAt >= q.since) &&
            (q?.until === undefined || l.reviewedAt < q.until) &&
            (q?.reviewItemId === undefined || l.reviewItemId === q.reviewItemId) &&
            (q?.flashcardId === undefined || l.flashcardId === q.flashcardId),
        )
        .sort((a, b) => (a.reviewedAt < b.reviewedAt ? -1 : a.reviewedAt > b.reviewedAt ? 1 : 0));
    },
    async lastLog() {
      let last: ReviewLogEntry | null = null;
      for (const l of values(t.reviewLogs)) if (!last || l.reviewedAt >= last.reviewedAt) last = l;
      return last;
    },
    async getSettings() {
      return t.srsSettings ?? DEFAULT_SRS_SETTINGS;
    },
    async updateSettings(patch) {
      const current = t.srsSettings ?? DEFAULT_SRS_SETTINGS;
      const defined = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
      t.srsSettings = { ...current, ...defined, updatedAt: now() };
      return t.srsSettings;
    },
  };

  const goals: GoalRepository = {
    async list() {
      return values(t.goals);
    },
    async create(input) {
      const ts = now();
      const created: Goal = { ...input, id: nextId(), createdAt: ts, updatedAt: ts };
      t.goals.set(created.id, created);
      return created;
    },
    async update(id, patch) {
      const updated = { ...must(t.goals, 'Goal', id), ...patch, updatedAt: now() };
      t.goals.set(id, updated);
      return updated;
    },
    async delete(id) {
      t.goals.delete(id);
    },
  };

  const habits: HabitRepository = {
    async list() {
      return values(t.habits);
    },
    async create(input) {
      const created: Habit = { ...input, id: nextId(), createdAt: now() };
      t.habits.set(created.id, created);
      return created;
    },
    async update(id, patch) {
      const updated = { ...must(t.habits, 'Habit', id), ...patch };
      t.habits.set(id, updated);
      return updated;
    },
  };

  const activity: ActivityRepository = {
    async log(input) {
      const created: ActivityEntry = { ...input, id: nextId(), createdAt: now() };
      t.activity.set(created.id, created);
      return created;
    },
    async listBetween(fromDay, toDay) {
      return values(t.activity).filter((a) => a.day >= fromDay && a.day <= toDay);
    },
  };

  const knowledge: KnowledgeRepository = {
    async listTopics() {
      return values(t.knowledgeTopics);
    },
    async getTopic(id) {
      return t.knowledgeTopics.get(id) ?? null;
    },
    async upsertPath(path) {
      let parent = null as KnowledgeTopic | null;
      for (let i = 0; i < path.length; i += 1) {
        const sub = path.slice(0, i + 1);
        const key = sub.join('\u0000').toLowerCase();
        let found: KnowledgeTopic | undefined = values(t.knowledgeTopics).find(
          (x) => x.path.join('\u0000').toLowerCase() === key,
        );
        if (!found) {
          const ts = now();
          found = { id: nextId(), parentId: parent?.id ?? null, name: sub[i] ?? '', path: sub, mastery: 0, nextReviewAt: null, createdAt: ts, updatedAt: ts };
          t.knowledgeTopics.set(found.id, found);
        }
        parent = found;
      }
      if (!parent) throw new Error('Knowledge path must not be empty');
      return parent;
    },
    async updateTopic(id, patch) {
      const updated = { ...must(t.knowledgeTopics, 'KnowledgeTopic', id), ...patch, updatedAt: now() };
      t.knowledgeTopics.set(id, updated);
      return updated;
    },
    async deleteTopic(id) {
      const doomed = new Set<Id>([id]);
      let grew = true;
      while (grew) {
        grew = false;
        for (const topic of t.knowledgeTopics.values()) {
          if (topic.parentId && doomed.has(topic.parentId) && !doomed.has(topic.id)) {
            doomed.add(topic.id);
            grew = true;
          }
        }
      }
      for (const topicId of doomed) t.knowledgeTopics.delete(topicId);
      for (const [rid, r] of t.knowledgeRatings) if (doomed.has(r.topicId)) t.knowledgeRatings.delete(rid);
    },
    async addRating(input) {
      must(t.knowledgeTopics, 'KnowledgeTopic', input.topicId);
      const created: KnowledgeRating = { ...input, id: nextId(), createdAt: now() };
      t.knowledgeRatings.set(created.id, created);
      return created;
    },
    async listRatings(topicId) {
      return values(t.knowledgeRatings).filter((r) => r.topicId === topicId);
    },
  };

  return {
    tables: t,
    profile,
    providers,
    agents,
    skills,
    conversations,
    messages,
    memory,
    feedback,
    lessonPlans,
    flashcards,
    reviews,
    goals,
    habits,
    activity,
    knowledge,
  };
}
