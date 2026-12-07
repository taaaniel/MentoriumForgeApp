/**
 * Core domain model of Mentorium Forge (MVP).
 * Pure TypeScript — no React Native, storage or AI-provider imports, so the same
 * model can later back an ASP.NET Core API or a React web client.
 *
 * Conventions: ids are UUID strings; timestamps are ISO-8601 strings (UTC).
 */

export type Id = string;
export type IsoDateTime = string;

/* ───────────────────────────── Profile ───────────────────────────── */

export type ThemePreference = 'system' | 'light' | 'dark';
export type AppLocale = 'pl' | 'en';

export interface Profile {
  readonly id: Id;
  readonly displayName: string;
  readonly locale: AppLocale;
  readonly themePreference: ThemePreference;
  /** Learning goals chosen during onboarding (free text tags). */
  readonly learningGoals: readonly string[];
  readonly onboardingCompletedAt: IsoDateTime | null;
  readonly createdAt: IsoDateTime;
  readonly updatedAt: IsoDateTime;
}

/* ─────────────────────────── AI providers ────────────────────────── */

export type AiProviderKind =
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'openrouter'
  | 'ollama'
  | 'lmstudio'
  | 'openai-compatible';

export interface ModelParameters {
  readonly temperature?: number;
  readonly maxTokens?: number;
  readonly topP?: number;
}

/** Stored in SQLite. The API key itself lives only in SecureStore (see KeyVault). */
export interface AiProviderConfig {
  readonly id: Id;
  readonly kind: AiProviderKind;
  readonly name: string;
  readonly baseUrl: string;
  readonly defaultModel: string;
  readonly params: ModelParameters;
  readonly isDefault: boolean;
  readonly createdAt: IsoDateTime;
  readonly updatedAt: IsoDateTime;
}

/* ───────────────────────────── Agents ────────────────────────────── */

export type AgentTemplateId =
  | 'english-coach'
  | 'frontend-interview'
  | 'dotnet-mentor'
  | 'study-assistant'
  | 'custom';

export interface Agent {
  readonly id: Id;
  readonly templateId: AgentTemplateId;
  readonly name: string;
  readonly description: string;
  /** System instructions written by the user (Markdown). */
  readonly instructions: string;
  /** null → use the default provider. */
  readonly providerId: Id | null;
  /** null → provider default model. */
  readonly model: string | null;
  /** Platform voice identifier for TTS, null → system default. */
  readonly voice: string | null;
  /** BCP-47 language of the conversation, e.g. 'en-US'. */
  readonly language: string;
  /** Free-form level, e.g. 'B1–B2 → C1' or 'mid'. */
  readonly difficulty: string;
  readonly sessionMinutes: number;
  readonly goals: readonly string[];
  readonly gradingRules: string;
  readonly useGlobalMemory: boolean;
  readonly skillIds: readonly Id[];
  readonly createdAt: IsoDateTime;
  readonly updatedAt: IsoDateTime;
  readonly archivedAt: IsoDateTime | null;
}

/* ─────────────────────── In-app skills (not Claude) ─────────────────────── */

export interface AppSkill {
  readonly id: Id;
  /** Stable slug, e.g. 'english-coach'. */
  readonly slug: string;
  readonly name: string;
  readonly description: string;
  /** Markdown body of SKILL.md (no executable content is ever run). */
  readonly instructions: string;
  /** YAML front-matter key/values. */
  readonly metadata: Readonly<Record<string, string>>;
  readonly version: number;
  readonly isActive: boolean;
  readonly builtIn: boolean;
  readonly createdAt: IsoDateTime;
  readonly updatedAt: IsoDateTime;
}

/* ─────────────────────────── Conversations ───────────────────────── */

export type ConversationMode = 'text' | 'voice';
export type ConversationStatus = 'active' | 'ended' | 'analyzed';

export interface Conversation {
  readonly id: Id;
  readonly agentId: Id;
  readonly mode: ConversationMode;
  readonly status: ConversationStatus;
  readonly title: string;
  readonly startedAt: IsoDateTime;
  readonly endedAt: IsoDateTime | null;
  /** Active speaking/typing time in seconds (excludes pauses). */
  readonly durationSec: number;
  readonly userComment: string | null;
  /** Lesson plan this session was started from, if any. */
  readonly lessonPlanId: Id | null;
}

export type MessageRole = 'user' | 'assistant' | 'system';
export type MessageStatus = 'complete' | 'pending' | 'failed' | 'cancelled';

export interface Message {
  readonly id: Id;
  readonly conversationId: Id;
  readonly role: MessageRole;
  readonly content: string;
  readonly status: MessageStatus;
  readonly error: string | null;
  readonly userComment: string | null;
  readonly createdAt: IsoDateTime;
}

/* ─────────────────────────────── Memory ──────────────────────────── */

export type MemoryScope = 'global' | 'agent' | 'conversation';
export type MemoryKind = 'fact' | 'mistake' | 'knowledge' | 'goal' | 'preference' | 'instruction';
export type MemoryStatus = 'active' | 'proposed' | 'rejected' | 'archived';
export type MemorySource = 'user' | 'ai';

export interface MemoryItem {
  readonly id: Id;
  readonly scope: MemoryScope;
  readonly agentId: Id | null;
  readonly conversationId: Id | null;
  readonly kind: MemoryKind;
  readonly content: string;
  /** 1 (low) – 5 (critical); used by the Context Builder budget. */
  readonly importance: number;
  readonly pinned: boolean;
  /** Locked items are never modified or archived by AI proposals. */
  readonly locked: boolean;
  readonly status: MemoryStatus;
  readonly source: MemorySource;
  /** How many times this item was seen again (e.g. a repeated mistake). */
  readonly occurrences: number;
  readonly createdAt: IsoDateTime;
  readonly updatedAt: IsoDateTime;
}

/* ───────────────────────── Session analysis ──────────────────────── */

export interface AnalysisMistake {
  readonly original: string;
  readonly correction: string;
  readonly explanation: string;
  /** Optional topic path, e.g. 'React > Rendering'. */
  readonly topic?: string;
}

export interface FlashcardProposal {
  readonly front: string;
  readonly back: string;
  readonly type: FlashcardType;
  readonly tags: readonly string[];
}

export interface MemoryUpdateProposal {
  readonly kind: MemoryKind;
  readonly scope: Exclude<MemoryScope, 'conversation'>;
  readonly content: string;
  readonly importance: number;
}

export interface NextLessonPlanProposal {
  readonly focus: string;
  readonly topics: readonly string[];
  readonly notes: string;
}

export interface SessionScores {
  /** 0–100 overall score. */
  readonly overall: number;
  /** Optional named sub-scores, e.g. { grammar: 70, fluency: 80 }. */
  readonly details: Readonly<Record<string, number>>;
}

/** Structured AI output, validated with Zod before it is stored. */
export interface SessionAnalysis {
  readonly summary: string;
  readonly strengths: readonly string[];
  readonly mistakes: readonly AnalysisMistake[];
  readonly repeatedMistakes: readonly string[];
  readonly knowledgeGaps: readonly string[];
  readonly recommendations: readonly string[];
  readonly flashcards: readonly FlashcardProposal[];
  readonly goals: readonly string[];
  readonly memoryUpdates: readonly MemoryUpdateProposal[];
  readonly nextLesson: NextLessonPlanProposal;
  readonly scores: SessionScores;
}

export type SuggestionDecision = 'pending' | 'accepted' | 'rejected';

export interface SessionFeedback {
  readonly id: Id;
  readonly conversationId: Id;
  /** Immutable AI original. */
  readonly original: SessionAnalysis;
  /** User-edited version (null until the user edits). */
  readonly edited: SessionAnalysis | null;
  readonly userComment: string | null;
  /** Decisions per suggestion key, e.g. 'flashcard:0', 'memory:2', 'goal:1'. */
  readonly decisions: Readonly<Record<string, SuggestionDecision>>;
  readonly model: string;
  readonly createdAt: IsoDateTime;
  readonly updatedAt: IsoDateTime;
}

/* ─────────────────────────── Lesson planning ─────────────────────── */

export interface LessonPlan {
  readonly id: Id;
  readonly agentId: Id;
  readonly sourceConversationId: Id | null;
  readonly focus: string;
  readonly topics: readonly string[];
  /** Topics the user forced to be repeated. */
  readonly forcedTopics: readonly string[];
  readonly notes: string;
  readonly createdAt: IsoDateTime;
  readonly consumedAt: IsoDateTime | null;
}

/* ───────────────────────────── Flashcards ────────────────────────── */

export type FlashcardType = 'basic' | 'reversed' | 'cloze' | 'code';
export type FlashcardStatus = 'proposed' | 'active' | 'suspended' | 'rejected';

export interface Deck {
  readonly id: Id;
  readonly name: string;
  readonly parentId: Id | null;
  readonly createdAt: IsoDateTime;
}

export interface Flashcard {
  readonly id: Id;
  readonly deckId: Id;
  readonly type: FlashcardType;
  readonly front: string;
  readonly back: string;
  readonly tags: readonly string[];
  readonly status: FlashcardStatus;
  readonly sourceConversationId: Id | null;
  /**
   * Language tag of a `code` card (e.g. 'typescript', 'csharp'); null/absent for
   * other types. Optional so older callers/backups stay valid.
   */
  readonly codeLanguage?: string | null;
  readonly createdAt: IsoDateTime;
  readonly updatedAt: IsoDateTime;
}

/* ─────────────────────── Spaced repetition (FSRS) ────────────────────── */

/** The four answer buttons (Anki/FSRS grades). */
export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

/** FSRS card state. */
export type ReviewItemState = 'new' | 'learning' | 'review' | 'relearning';

/**
 * Which side/part of a flashcard is studied:
 * - basic / code → one 'forward' item,
 * - reversed → 'forward' + 'reverse',
 * - cloze → one 'cloze' item per deletion number ({{c1::…}} → ordinal 1).
 */
export type ReviewItemKind = 'forward' | 'reverse' | 'cloze';

/** FSRS memory/scheduling state (ts-fsrs FSRS-7 card fields). */
export interface ReviewSchedule {
  readonly state: ReviewItemState;
  readonly dueAt: IsoDateTime;
  readonly stability: number;
  /** FSRS-7 fast-trace stability. */
  readonly stabilityFast: number;
  readonly difficulty: number;
  /** Interval (days, fractional) set at the last review. */
  readonly scheduledDays: number;
  /** Index into the (re)learning steps. */
  readonly learningStep: number;
  readonly reps: number;
  readonly lapses: number;
  readonly lastReviewAt: IsoDateTime | null;
}

/** One schedulable unit of a flashcard (see ReviewItemKind). */
export interface ReviewItem extends ReviewSchedule {
  readonly id: Id;
  readonly flashcardId: Id;
  readonly kind: ReviewItemKind;
  /** Cloze deletion number (1 for c1); 0 for forward/reverse. */
  readonly ordinal: number;
  readonly createdAt: IsoDateTime;
  readonly updatedAt: IsoDateTime;
}

/** Immutable review history row (also used for undo and daily limits). */
export interface ReviewLogEntry {
  readonly id: Id;
  readonly reviewItemId: Id;
  readonly flashcardId: Id;
  readonly rating: ReviewRating;
  readonly reviewedAt: IsoDateTime;
  /** Answer time in ms (null when unknown). */
  readonly durationMs: number | null;
  /** Days since the previous review (0 for the first one). */
  readonly elapsedDays: number;
  /** Schedule before the review (restored by undo). */
  readonly prior: ReviewSchedule;
  readonly stateAfter: ReviewItemState;
  readonly dueAfter: IsoDateTime;
  readonly scheduledDaysAfter: number;
}

/** User SRS settings (single row). */
export interface SrsSettings {
  /** Target probability of recall, 0.7–0.99 (default 0.9). */
  readonly desiredRetention: number;
  /** New items introduced per local day (default 20). */
  readonly dailyNewLimit: number;
  /** Reviews of 'review'-state items per local day (default 200). */
  readonly dailyReviewLimit: number;
  /** Maximum interval in days (default 36500). */
  readonly maximumIntervalDays: number;
  readonly updatedAt: IsoDateTime | null;
}

/* ───────────────────────── Goals & habits ────────────────────────── */

export type GoalHorizon = 'short' | 'long';
export type GoalStatus = 'proposed' | 'active' | 'done' | 'archived';

export interface Goal {
  readonly id: Id;
  readonly title: string;
  readonly description: string;
  readonly horizon: GoalHorizon;
  readonly status: GoalStatus;
  readonly source: MemorySource;
  readonly agentId: Id | null;
  readonly dueDate: IsoDateTime | null;
  readonly createdAt: IsoDateTime;
  readonly updatedAt: IsoDateTime;
}

export interface Habit {
  readonly id: Id;
  readonly title: string;
  /** Agent to start when the habit is performed (e.g. English Coach). */
  readonly agentId: Id | null;
  /** Habit type: a conversation with an agent or a flashcard review. */
  readonly kind: 'conversation' | 'flashcards';
  readonly targetMinutes: number;
  readonly isActive: boolean;
  /** 'HH:mm' local time for the reminder, null → no reminder. */
  readonly reminderTime: string | null;
  readonly createdAt: IsoDateTime;
}

export interface ActivityEntry {
  readonly id: Id;
  readonly type: 'conversation' | 'review' | 'habit';
  readonly refId: Id | null;
  readonly minutes: number;
  /** Local calendar day 'YYYY-MM-DD'. */
  readonly day: string;
  readonly createdAt: IsoDateTime;
}

/* ─────────────────────────── Knowledge map ─────────────────────────── */

export interface KnowledgeTopic {
  readonly id: Id;
  readonly parentId: Id | null;
  readonly name: string;
  /** Full path from the root, e.g. ['Frontend', 'React', 'Rendering']. */
  readonly path: readonly string[];
  /** 0–100, weighted recent average of ratings. */
  readonly mastery: number;
  readonly nextReviewAt: IsoDateTime | null;
  readonly createdAt: IsoDateTime;
  readonly updatedAt: IsoDateTime;
}

export type KnowledgeRatingSource = 'ai' | 'user';

export interface KnowledgeRating {
  readonly id: Id;
  readonly topicId: Id;
  readonly conversationId: Id | null;
  /** 0–100. */
  readonly score: number;
  readonly source: KnowledgeRatingSource;
  readonly note: string;
  readonly createdAt: IsoDateTime;
}
