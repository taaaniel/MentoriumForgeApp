import type {
  ActivityEntry,
  Agent,
  AiProviderConfig,
  AppSkill,
  Conversation,
  Deck,
  Flashcard,
  FlashcardStatus,
  Goal,
  Habit,
  Id,
  KnowledgeRating,
  KnowledgeTopic,
  LessonPlan,
  MemoryItem,
  MemoryKind,
  MemoryScope,
  MemoryStatus,
  Message,
  Profile,
  ReviewItem,
  ReviewLogEntry,
  ReviewSchedule,
  SessionFeedback,
  SrsSettings,
} from './types';

/**
 * Repository ports. Implemented with Drizzle + SQLite in src/data/, and with
 * in-memory fakes in tests. Domain services depend only on these interfaces.
 * All `create` methods generate id + timestamps; `update` methods bump updatedAt.
 */

export type NewEntity<T> = Omit<T, 'id' | 'createdAt' | 'updatedAt'>;
export type Patch<T> = Partial<Omit<T, 'id' | 'createdAt' | 'updatedAt'>>;

export interface ProfileRepository {
  get(): Promise<Profile | null>;
  upsert(profile: NewEntity<Profile>): Promise<Profile>;
  update(patch: Patch<Profile>): Promise<Profile>;
}

export interface ProviderRepository {
  list(): Promise<AiProviderConfig[]>;
  get(id: Id): Promise<AiProviderConfig | null>;
  getDefault(): Promise<AiProviderConfig | null>;
  create(input: NewEntity<AiProviderConfig>): Promise<AiProviderConfig>;
  update(id: Id, patch: Patch<AiProviderConfig>): Promise<AiProviderConfig>;
  /** Makes `id` the only default provider. */
  setDefault(id: Id): Promise<void>;
  delete(id: Id): Promise<void>;
}

export interface AgentRepository {
  list(options?: { includeArchived?: boolean }): Promise<Agent[]>;
  get(id: Id): Promise<Agent | null>;
  create(input: NewEntity<Agent>): Promise<Agent>;
  update(id: Id, patch: Patch<Agent>): Promise<Agent>;
  /** Soft delete (keeps history). */
  archive(id: Id): Promise<void>;
  /** Hard delete agent and its agent-scoped memory; conversations are kept. */
  delete(id: Id): Promise<void>;
}

export interface SkillRepository {
  list(options?: { activeOnly?: boolean }): Promise<AppSkill[]>;
  get(id: Id): Promise<AppSkill | null>;
  getBySlug(slug: string): Promise<AppSkill | null>;
  create(input: NewEntity<AppSkill>): Promise<AppSkill>;
  /** Creates a new version: increments `version`, keeps the previous one in history. */
  update(id: Id, patch: Patch<AppSkill>): Promise<AppSkill>;
  /** Current version first, then previous versions, newest first. */
  history(id: Id): Promise<AppSkill[]>;
  delete(id: Id): Promise<void>;
}

export interface ConversationRepository {
  list(options?: { agentId?: Id; limit?: number }): Promise<Conversation[]>;
  get(id: Id): Promise<Conversation | null>;
  /** Most recent conversation still in status 'active' for the agent (resume). */
  findActive(agentId: Id): Promise<Conversation | null>;
  create(input: Omit<Conversation, 'id'>): Promise<Conversation>;
  update(id: Id, patch: Partial<Omit<Conversation, 'id'>>): Promise<Conversation>;
  delete(id: Id): Promise<void>;
}

export interface MessageRepository {
  listByConversation(conversationId: Id): Promise<Message[]>;
  /** Persisted immediately — called for every message during the conversation. */
  append(input: Omit<Message, 'id' | 'createdAt'>): Promise<Message>;
  update(id: Id, patch: Partial<Pick<Message, 'content' | 'status' | 'error' | 'userComment'>>): Promise<Message>;
}

export interface MemoryQuery {
  readonly scope?: MemoryScope;
  readonly agentId?: Id | null;
  readonly kinds?: readonly MemoryKind[];
  readonly statuses?: readonly MemoryStatus[];
}

export interface MemoryRepository {
  list(query?: MemoryQuery): Promise<MemoryItem[]>;
  get(id: Id): Promise<MemoryItem | null>;
  create(input: NewEntity<MemoryItem>): Promise<MemoryItem>;
  update(id: Id, patch: Patch<MemoryItem>): Promise<MemoryItem>;
  delete(id: Id): Promise<void>;
}

export interface FeedbackRepository {
  getByConversation(conversationId: Id): Promise<SessionFeedback | null>;
  listRecent(options: { agentId?: Id; limit: number }): Promise<SessionFeedback[]>;
  create(input: NewEntity<SessionFeedback>): Promise<SessionFeedback>;
  update(id: Id, patch: Patch<Pick<SessionFeedback, 'edited' | 'userComment' | 'decisions'>>): Promise<SessionFeedback>;
}

export interface LessonPlanRepository {
  get(id: Id): Promise<LessonPlan | null>;
  /** Latest not-yet-consumed plan for the agent. */
  getPending(agentId: Id): Promise<LessonPlan | null>;
  create(input: Omit<LessonPlan, 'id' | 'createdAt'>): Promise<LessonPlan>;
  update(id: Id, patch: Partial<Omit<LessonPlan, 'id' | 'createdAt'>>): Promise<LessonPlan>;
}

export interface FlashcardRepository {
  listDecks(): Promise<Deck[]>;
  createDeck(input: Omit<Deck, 'id' | 'createdAt'>): Promise<Deck>;
  list(options?: { deckId?: Id; statuses?: readonly FlashcardStatus[] }): Promise<Flashcard[]>;
  create(input: NewEntity<Flashcard>): Promise<Flashcard>;
  update(id: Id, patch: Patch<Flashcard>): Promise<Flashcard>;
  delete(id: Id): Promise<void>;
  get(id: Id): Promise<Flashcard | null>;
  updateDeck(id: Id, patch: Partial<Omit<Deck, 'id' | 'createdAt'>>): Promise<Deck>;
  /** Deletes the deck, its subdecks and their cards (cascade). */
  deleteDeck(id: Id): Promise<void>;
}

export interface ReviewLogQuery {
  /** Inclusive lower bound on reviewedAt (ISO). */
  readonly since?: string;
  /** Exclusive upper bound on reviewedAt (ISO). */
  readonly until?: string;
  readonly reviewItemId?: Id;
  readonly flashcardId?: Id;
}

/**
 * SRS persistence: per-card review items (FSRS state), the review log and the
 * single SRS settings row. Implemented in src/data/repositories/reviewRepository.ts.
 */
export interface ReviewRepository {
  listItems(options?: { flashcardIds?: readonly Id[] }): Promise<ReviewItem[]>;
  getItem(id: Id): Promise<ReviewItem | null>;
  createItems(inputs: readonly NewEntity<ReviewItem>[]): Promise<ReviewItem[]>;
  deleteItems(ids: readonly Id[]): Promise<void>;
  /** Atomically stores the new schedule and appends the log row. */
  recordReview(itemId: Id, schedule: ReviewSchedule, log: Omit<ReviewLogEntry, 'id'>): Promise<{ item: ReviewItem; log: ReviewLogEntry }>;
  /** Atomically restores `log.prior` on the item and deletes the log row. */
  revertReview(logId: Id): Promise<ReviewItem>;
  /** Ordered by reviewedAt ascending. */
  listLogs(query?: ReviewLogQuery): Promise<ReviewLogEntry[]>;
  /** Most recent log row (by reviewedAt, then insertion). */
  lastLog(): Promise<ReviewLogEntry | null>;
  /** Stored settings merged over DEFAULT_SRS_SETTINGS. */
  getSettings(): Promise<SrsSettings>;
  updateSettings(patch: Partial<Omit<SrsSettings, 'updatedAt'>>): Promise<SrsSettings>;
}

export interface GoalRepository {
  list(): Promise<Goal[]>;
  create(input: NewEntity<Goal>): Promise<Goal>;
  update(id: Id, patch: Patch<Goal>): Promise<Goal>;
  delete(id: Id): Promise<void>;
}

export interface HabitRepository {
  list(): Promise<Habit[]>;
  create(input: Omit<Habit, 'id' | 'createdAt'>): Promise<Habit>;
  update(id: Id, patch: Partial<Omit<Habit, 'id' | 'createdAt'>>): Promise<Habit>;
}

export interface ActivityRepository {
  log(input: Omit<ActivityEntry, 'id' | 'createdAt'>): Promise<ActivityEntry>;
  /** Entries with `day` in [fromDay, toDay] inclusive ('YYYY-MM-DD'). */
  listBetween(fromDay: string, toDay: string): Promise<ActivityEntry[]>;
}

/** Everything the app needs, created once at startup (see src/data/createRepositories.ts). */
export interface KnowledgeRepository {
  listTopics(): Promise<KnowledgeTopic[]>;
  getTopic(id: Id): Promise<KnowledgeTopic | null>;
  /** Finds or creates the topic at `path`, creating missing ancestors. Returns the leaf. */
  upsertPath(path: readonly string[]): Promise<KnowledgeTopic>;
  updateTopic(id: Id, patch: Partial<Pick<KnowledgeTopic, 'name' | 'mastery' | 'nextReviewAt'>>): Promise<KnowledgeTopic>;
  /** Deletes the topic, all its descendants and their ratings. */
  deleteTopic(id: Id): Promise<void>;
  addRating(input: Omit<KnowledgeRating, 'id' | 'createdAt'>): Promise<KnowledgeRating>;
  /** Oldest first. */
  listRatings(topicId: Id): Promise<KnowledgeRating[]>;
}

export interface Repositories {
  readonly profile: ProfileRepository;
  readonly providers: ProviderRepository;
  readonly agents: AgentRepository;
  readonly skills: SkillRepository;
  readonly conversations: ConversationRepository;
  readonly messages: MessageRepository;
  readonly memory: MemoryRepository;
  readonly feedback: FeedbackRepository;
  readonly lessonPlans: LessonPlanRepository;
  readonly flashcards: FlashcardRepository;
  readonly reviews: ReviewRepository;
  readonly goals: GoalRepository;
  readonly habits: HabitRepository;
  readonly activity: ActivityRepository;
  readonly knowledge: KnowledgeRepository;
}
