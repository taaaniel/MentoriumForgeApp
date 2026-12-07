/**
 * Drizzle schema of the local SQLite database (expo-sqlite in the app,
 * better-sqlite3 in tests). Property keys mirror the domain types in
 * `src/domain/types.ts` so rows map 1:1 to domain objects; column names are
 * snake_case. Arrays/objects are JSON text, booleans are 0/1 integers.
 *
 * Changing this file? Run `npm run db:generate` and commit the new migration.
 * Never edit an already-shipped migration — user data depends on it.
 */
import { sql } from 'drizzle-orm';
import {
  type AnySQLiteColumn,
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

import type {
  ActivityEntry,
  AgentTemplateId,
  AiProviderKind,
  AppLocale,
  ConversationMode,
  ConversationStatus,
  FlashcardStatus,
  FlashcardType,
  GoalHorizon,
  GoalStatus,
  Habit,
  KnowledgeRating,
  MemoryKind,
  MemoryScope,
  MemorySource,
  MemoryStatus,
  MessageRole,
  MessageStatus,
  ModelParameters,
  ReviewItemKind,
  ReviewItemState,
  ReviewRating,
  ReviewSchedule,
  SessionAnalysis,
  SuggestionDecision,
  ThemePreference,
} from '@/domain/types';

/** Enum value lists (text columns are typed with them; SQLite does not enforce). */
const providerKinds = [
  'openai',
  'anthropic',
  'gemini',
  'openrouter',
  'ollama',
  'lmstudio',
  'openai-compatible',
] as const satisfies readonly AiProviderKind[];

const templateIds = [
  'english-coach',
  'frontend-interview',
  'dotnet-mentor',
  'study-assistant',
  'custom',
] as const satisfies readonly AgentTemplateId[];

const json = <T>(name: string) => text(name, { mode: 'json' }).$type<T>();
const bool = (name: string) => integer(name, { mode: 'boolean' });

/* ───────────────────────────── Profile (single row) ───────────────────────────── */

export const profile = sqliteTable('profile', {
  id: text('id').primaryKey(),
  displayName: text('display_name').notNull(),
  locale: text('locale').$type<AppLocale>().notNull(),
  themePreference: text('theme_preference').$type<ThemePreference>().notNull(),
  learningGoals: json<readonly string[]>('learning_goals').notNull(),
  onboardingCompletedAt: text('onboarding_completed_at'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

/* ───────────────────────────── AI providers ───────────────────────────── */

/** No API keys here — keys live only in SecureStore. */
export const aiProviders = sqliteTable(
  'ai_providers',
  {
    id: text('id').primaryKey(),
    kind: text('kind', { enum: providerKinds }).notNull(),
    name: text('name').notNull(),
    baseUrl: text('base_url').notNull(),
    defaultModel: text('default_model').notNull(),
    params: json<ModelParameters>('params').notNull(),
    isDefault: bool('is_default').notNull().default(false),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    // At most one default provider.
    uniqueIndex('ai_providers_single_default').on(t.isDefault).where(sql`${t.isDefault} = 1`),
  ],
);

/* ───────────────────────────── Agents ───────────────────────────── */

export const agents = sqliteTable(
  'agents',
  {
    id: text('id').primaryKey(),
    templateId: text('template_id', { enum: templateIds }).notNull(),
    name: text('name').notNull(),
    description: text('description').notNull(),
    instructions: text('instructions').notNull(),
    providerId: text('provider_id').references(() => aiProviders.id, { onDelete: 'set null' }),
    model: text('model'),
    voice: text('voice'),
    language: text('language').notNull(),
    difficulty: text('difficulty').notNull(),
    sessionMinutes: integer('session_minutes').notNull(),
    goals: json<readonly string[]>('goals').notNull(),
    gradingRules: text('grading_rules').notNull(),
    useGlobalMemory: bool('use_global_memory').notNull(),
    skillIds: json<readonly string[]>('skill_ids').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    archivedAt: text('archived_at'),
  },
  (t) => [index('agents_archived_idx').on(t.archivedAt)],
);

/* ───────────────────────────── In-app skills ───────────────────────────── */

export const appSkills = sqliteTable('app_skills', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  instructions: text('instructions').notNull(),
  metadata: json<Readonly<Record<string, string>>>('metadata').notNull(),
  version: integer('version').notNull(),
  isActive: bool('is_active').notNull(),
  builtIn: bool('built_in').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

/** Snapshot of a superseded skill version (written by SkillRepository.update). */
export const appSkillVersions = sqliteTable(
  'app_skill_versions',
  {
    id: text('id').primaryKey(),
    skillId: text('skill_id')
      .notNull()
      .references(() => appSkills.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    description: text('description').notNull(),
    instructions: text('instructions').notNull(),
    metadata: json<Readonly<Record<string, string>>>('metadata').notNull(),
    isActive: bool('is_active').notNull(),
    builtIn: bool('built_in').notNull(),
    /** createdAt / updatedAt of the skill at the time of the snapshot. */
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    /** When this version was superseded. */
    supersededAt: text('superseded_at').notNull(),
  },
  (t) => [uniqueIndex('app_skill_versions_skill_version_uq').on(t.skillId, t.version)],
);

/* ───────────────────────────── Conversations ───────────────────────────── */

/**
 * `agent_id` / `lesson_plan_id` intentionally have no FK: conversations are kept
 * when an agent is hard-deleted (see AgentRepository.delete).
 */
export const conversations = sqliteTable(
  'conversations',
  {
    id: text('id').primaryKey(),
    agentId: text('agent_id').notNull(),
    mode: text('mode').$type<ConversationMode>().notNull(),
    status: text('status').$type<ConversationStatus>().notNull(),
    title: text('title').notNull(),
    startedAt: text('started_at').notNull(),
    endedAt: text('ended_at'),
    durationSec: integer('duration_sec').notNull().default(0),
    userComment: text('user_comment'),
    lessonPlanId: text('lesson_plan_id'),
  },
  (t) => [
    index('conversations_agent_status_idx').on(t.agentId, t.status, t.startedAt),
    index('conversations_started_idx').on(t.startedAt),
  ],
);

export const messages = sqliteTable(
  'messages',
  {
    id: text('id').primaryKey(),
    conversationId: text('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    role: text('role').$type<MessageRole>().notNull(),
    content: text('content').notNull(),
    status: text('status').$type<MessageStatus>().notNull(),
    error: text('error'),
    userComment: text('user_comment'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('messages_conversation_created_idx').on(t.conversationId, t.createdAt)],
);

/* ───────────────────────────── Memory ───────────────────────────── */

export const memoryItems = sqliteTable(
  'memory_items',
  {
    id: text('id').primaryKey(),
    scope: text('scope').$type<MemoryScope>().notNull(),
    /** No FK: agent-scoped rows are removed explicitly by AgentRepository.delete. */
    agentId: text('agent_id'),
    conversationId: text('conversation_id').references(() => conversations.id, {
      onDelete: 'cascade',
    }),
    kind: text('kind').$type<MemoryKind>().notNull(),
    content: text('content').notNull(),
    importance: integer('importance').notNull(),
    pinned: bool('pinned').notNull(),
    locked: bool('locked').notNull(),
    status: text('status').$type<MemoryStatus>().notNull(),
    source: text('source').$type<MemorySource>().notNull(),
    occurrences: integer('occurrences').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    index('memory_scope_agent_status_idx').on(t.scope, t.agentId, t.status),
    index('memory_agent_idx').on(t.agentId),
    index('memory_conversation_idx').on(t.conversationId),
  ],
);

/* ───────────────────────────── Session feedback ───────────────────────────── */

export const sessionFeedback = sqliteTable(
  'session_feedback',
  {
    id: text('id').primaryKey(),
    conversationId: text('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    original: json<SessionAnalysis>('original').notNull(),
    edited: json<SessionAnalysis>('edited'),
    userComment: text('user_comment'),
    decisions: json<Readonly<Record<string, SuggestionDecision>>>('decisions').notNull(),
    model: text('model').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    uniqueIndex('session_feedback_conversation_uq').on(t.conversationId),
    index('session_feedback_created_idx').on(t.createdAt),
  ],
);

/* ───────────────────────────── Lesson plans ───────────────────────────── */

export const lessonPlans = sqliteTable(
  'lesson_plans',
  {
    id: text('id').primaryKey(),
    agentId: text('agent_id')
      .notNull()
      .references(() => agents.id, { onDelete: 'cascade' }),
    sourceConversationId: text('source_conversation_id').references(() => conversations.id, {
      onDelete: 'set null',
    }),
    focus: text('focus').notNull(),
    topics: json<readonly string[]>('topics').notNull(),
    forcedTopics: json<readonly string[]>('forced_topics').notNull(),
    notes: text('notes').notNull(),
    createdAt: text('created_at').notNull(),
    consumedAt: text('consumed_at'),
  },
  (t) => [index('lesson_plans_agent_pending_idx').on(t.agentId, t.consumedAt, t.createdAt)],
);

/* ───────────────────────────── Flashcards ───────────────────────────── */

export const decks = sqliteTable(
  'decks',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    parentId: text('parent_id').references((): AnySQLiteColumn => decks.id, {
      onDelete: 'cascade',
    }),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('decks_parent_idx').on(t.parentId)],
);

export const flashcards = sqliteTable(
  'flashcards',
  {
    id: text('id').primaryKey(),
    deckId: text('deck_id')
      .notNull()
      .references(() => decks.id, { onDelete: 'cascade' }),
    type: text('type').$type<FlashcardType>().notNull(),
    front: text('front').notNull(),
    back: text('back').notNull(),
    tags: json<readonly string[]>('tags').notNull(),
    status: text('status').$type<FlashcardStatus>().notNull(),
    sourceConversationId: text('source_conversation_id').references(() => conversations.id, {
      onDelete: 'set null',
    }),
    /** Language tag of `code` cards (e.g. 'typescript'); null otherwise. */
    codeLanguage: text('code_language'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [index('flashcards_deck_status_idx').on(t.deckId, t.status)],
);

/* ───────────────────────────── Spaced repetition (FSRS) ───────────────────────────── */

/**
 * One FSRS-scheduled unit per flashcard side / cloze deletion
 * (basic & code → forward; reversed → forward + reverse; cloze → one per cN).
 */
export const reviewItems = sqliteTable(
  'review_items',
  {
    id: text('id').primaryKey(),
    flashcardId: text('flashcard_id')
      .notNull()
      .references(() => flashcards.id, { onDelete: 'cascade' }),
    kind: text('kind').$type<ReviewItemKind>().notNull(),
    ordinal: integer('ordinal').notNull().default(0),
    state: text('state').$type<ReviewItemState>().notNull(),
    dueAt: text('due_at').notNull(),
    stability: real('stability').notNull(),
    stabilityFast: real('stability_fast').notNull(),
    difficulty: real('difficulty').notNull(),
    scheduledDays: real('scheduled_days').notNull(),
    learningStep: integer('learning_step').notNull(),
    reps: integer('reps').notNull(),
    lapses: integer('lapses').notNull(),
    lastReviewAt: text('last_review_at'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    uniqueIndex('review_items_card_kind_ordinal_uq').on(t.flashcardId, t.kind, t.ordinal),
    index('review_items_state_due_idx').on(t.state, t.dueAt),
  ],
);

/**
 * Review history. `review_item_id` has no FK so history survives when an item
 * disappears (e.g. a cloze deletion removed by an edit); rows go away with the card.
 */
export const reviewLogs = sqliteTable(
  'review_logs',
  {
    id: text('id').primaryKey(),
    reviewItemId: text('review_item_id').notNull(),
    flashcardId: text('flashcard_id')
      .notNull()
      .references(() => flashcards.id, { onDelete: 'cascade' }),
    rating: text('rating').$type<ReviewRating>().notNull(),
    reviewedAt: text('reviewed_at').notNull(),
    durationMs: integer('duration_ms'),
    elapsedDays: real('elapsed_days').notNull(),
    prior: json<ReviewSchedule>('prior').notNull(),
    stateAfter: text('state_after').$type<ReviewItemState>().notNull(),
    dueAfter: text('due_after').notNull(),
    scheduledDaysAfter: real('scheduled_days_after').notNull(),
  },
  (t) => [
    index('review_logs_reviewed_idx').on(t.reviewedAt),
    index('review_logs_item_idx').on(t.reviewItemId),
    index('review_logs_card_idx').on(t.flashcardId),
  ],
);

/** Single row (id = 'default'); missing row → DEFAULT_SRS_SETTINGS. */
export const srsSettings = sqliteTable('srs_settings', {
  id: text('id').primaryKey(),
  desiredRetention: real('desired_retention').notNull(),
  dailyNewLimit: integer('daily_new_limit').notNull(),
  dailyReviewLimit: integer('daily_review_limit').notNull(),
  maximumIntervalDays: integer('maximum_interval_days').notNull(),
  updatedAt: text('updated_at').notNull(),
});

/* ───────────────────────────── Goals, habits, activity ───────────────────────────── */

export const goals = sqliteTable(
  'goals',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    description: text('description').notNull(),
    horizon: text('horizon').$type<GoalHorizon>().notNull(),
    status: text('status').$type<GoalStatus>().notNull(),
    source: text('source').$type<MemorySource>().notNull(),
    agentId: text('agent_id').references(() => agents.id, { onDelete: 'set null' }),
    dueDate: text('due_date'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [index('goals_status_idx').on(t.status)],
);

export const habits = sqliteTable('habits', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  agentId: text('agent_id').references(() => agents.id, { onDelete: 'set null' }),
  kind: text('kind').$type<Habit['kind']>().notNull(),
  targetMinutes: integer('target_minutes').notNull(),
  isActive: bool('is_active').notNull(),
  reminderTime: text('reminder_time'),
  createdAt: text('created_at').notNull(),
});

export const activity = sqliteTable(
  'activity',
  {
    id: text('id').primaryKey(),
    type: text('type').$type<ActivityEntry['type']>().notNull(),
    /** Polymorphic reference (conversation / flashcard / habit) — no FK. */
    refId: text('ref_id'),
    minutes: integer('minutes').notNull(),
    day: text('day').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('activity_day_idx').on(t.day)],
);

/* ───────────────────────────── Knowledge map ───────────────────────────── */

export const knowledgeTopics = sqliteTable(
  'knowledge_topics',
  {
    id: text('id').primaryKey(),
    parentId: text('parent_id').references((): AnySQLiteColumn => knowledgeTopics.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    path: json<readonly string[]>('path').notNull(),
    mastery: integer('mastery').notNull(),
    nextReviewAt: text('next_review_at'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [index('knowledge_topics_parent_idx').on(t.parentId)],
);

export const knowledgeRatings = sqliteTable(
  'knowledge_ratings',
  {
    id: text('id').primaryKey(),
    topicId: text('topic_id')
      .notNull()
      .references(() => knowledgeTopics.id, { onDelete: 'cascade' }),
    conversationId: text('conversation_id').references(() => conversations.id, { onDelete: 'set null' }),
    score: integer('score').notNull(),
    source: text('source').$type<KnowledgeRating['source']>().notNull(),
    note: text('note').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('knowledge_ratings_topic_idx').on(t.topicId)],
);
