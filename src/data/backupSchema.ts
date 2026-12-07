/**
 * Zod schema of the backup file (version 1). Unknown keys are stripped, so a
 * tampered file cannot smuggle extra columns (e.g. an `apiKey`) into SQLite.
 */
import { z } from 'zod';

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
  KnowledgeRating,
  KnowledgeTopic,
  LessonPlan,
  MemoryItem,
  Message,
  Profile,
  ReviewItem,
  ReviewLogEntry,
  ReviewSchedule,
  SessionAnalysis,
  SessionFeedback,
} from '@/domain/types';

import type { appSkillVersions, srsSettings } from './db/schema';

export const BACKUP_FORMAT = 'mentorium-forge-backup';
export const BACKUP_FORMAT_VERSION = 1;

export type AppSkillVersionRow = typeof appSkillVersions.$inferSelect;
export type SrsSettingsRow = typeof srsSettings.$inferSelect;

const id = z.string().min(1);
const timestamp = z.string().min(1);
const nullableId = id.nullable();
const nullableTimestamp = timestamp.nullable();
const strings = z.array(z.string());
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const memoryKind = z.enum(['fact', 'mistake', 'knowledge', 'goal', 'preference', 'instruction']);
const memorySource = z.enum(['user', 'ai']);
const flashcardType = z.enum(['basic', 'reversed', 'cloze', 'code']);

const profileSchema: z.ZodType<Profile> = z.object({
  id,
  displayName: z.string(),
  locale: z.enum(['pl', 'en']),
  themePreference: z.enum(['system', 'light', 'dark']),
  learningGoals: strings,
  onboardingCompletedAt: nullableTimestamp,
  createdAt: timestamp,
  updatedAt: timestamp,
});

const providerSchema: z.ZodType<AiProviderConfig> = z.object({
  id,
  kind: z.enum(['openai', 'anthropic', 'gemini', 'openrouter', 'ollama', 'lmstudio', 'openai-compatible']),
  name: z.string(),
  baseUrl: z.string(),
  defaultModel: z.string(),
  params: z.object({
    temperature: z.number().optional(),
    maxTokens: z.number().int().optional(),
    topP: z.number().optional(),
  }),
  isDefault: z.boolean(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

const agentSchema: z.ZodType<Agent> = z.object({
  id,
  templateId: z.enum(['english-coach', 'frontend-interview', 'dotnet-mentor', 'study-assistant', 'custom']),
  name: z.string(),
  description: z.string(),
  instructions: z.string(),
  providerId: nullableId,
  model: z.string().nullable(),
  voice: z.string().nullable(),
  language: z.string(),
  difficulty: z.string(),
  sessionMinutes: z.number().int().nonnegative(),
  goals: strings,
  gradingRules: z.string(),
  useGlobalMemory: z.boolean(),
  skillIds: z.array(id),
  createdAt: timestamp,
  updatedAt: timestamp,
  archivedAt: nullableTimestamp,
});

const skillFields = {
  slug: z.string().min(1),
  name: z.string(),
  description: z.string(),
  instructions: z.string(),
  metadata: z.record(z.string(), z.string()),
  version: z.number().int().positive(),
  isActive: z.boolean(),
  builtIn: z.boolean(),
  createdAt: timestamp,
  updatedAt: timestamp,
};

const skillSchema: z.ZodType<AppSkill> = z.object({ id, ...skillFields });

const skillVersionSchema: z.ZodType<AppSkillVersionRow> = z.object({
  id,
  skillId: id,
  ...skillFields,
  supersededAt: timestamp,
});

const conversationSchema: z.ZodType<Conversation> = z.object({
  id,
  agentId: id,
  mode: z.enum(['text', 'voice']),
  status: z.enum(['active', 'ended', 'analyzed']),
  title: z.string(),
  startedAt: timestamp,
  endedAt: nullableTimestamp,
  durationSec: z.number().int().nonnegative(),
  userComment: z.string().nullable(),
  lessonPlanId: nullableId,
});

const messageSchema: z.ZodType<Message> = z.object({
  id,
  conversationId: id,
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string(),
  status: z.enum(['complete', 'pending', 'failed', 'cancelled']),
  error: z.string().nullable(),
  userComment: z.string().nullable(),
  createdAt: timestamp,
});

const memorySchema: z.ZodType<MemoryItem> = z.object({
  id,
  scope: z.enum(['global', 'agent', 'conversation']),
  agentId: nullableId,
  conversationId: nullableId,
  kind: memoryKind,
  content: z.string(),
  importance: z.number().int().min(1).max(5),
  pinned: z.boolean(),
  locked: z.boolean(),
  status: z.enum(['active', 'proposed', 'rejected', 'archived']),
  source: memorySource,
  occurrences: z.number().int().nonnegative(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

const analysisSchema: z.ZodType<SessionAnalysis> = z.object({
  summary: z.string(),
  strengths: strings,
  mistakes: z.array(
    z.object({
      original: z.string(),
      correction: z.string(),
      explanation: z.string(),
      topic: z.string().optional(),
    }),
  ),
  repeatedMistakes: strings,
  knowledgeGaps: strings,
  recommendations: strings,
  flashcards: z.array(z.object({ front: z.string(), back: z.string(), type: flashcardType, tags: strings })),
  goals: strings,
  memoryUpdates: z.array(
    z.object({
      kind: memoryKind,
      scope: z.enum(['global', 'agent']),
      content: z.string(),
      importance: z.number(),
    }),
  ),
  nextLesson: z.object({ focus: z.string(), topics: strings, notes: z.string() }),
  scores: z.object({ overall: z.number(), details: z.record(z.string(), z.number()) }),
});

const feedbackSchema: z.ZodType<SessionFeedback> = z.object({
  id,
  conversationId: id,
  original: analysisSchema,
  edited: analysisSchema.nullable(),
  userComment: z.string().nullable(),
  decisions: z.record(z.string(), z.enum(['pending', 'accepted', 'rejected'])),
  model: z.string(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

const lessonPlanSchema: z.ZodType<LessonPlan> = z.object({
  id,
  agentId: id,
  sourceConversationId: nullableId,
  focus: z.string(),
  topics: strings,
  forcedTopics: strings,
  notes: z.string(),
  createdAt: timestamp,
  consumedAt: nullableTimestamp,
});

const deckSchema: z.ZodType<Deck> = z.object({
  id,
  name: z.string(),
  parentId: nullableId,
  createdAt: timestamp,
});

const flashcardSchema: z.ZodType<Flashcard> = z.object({
  id,
  deckId: id,
  type: flashcardType,
  front: z.string(),
  back: z.string(),
  tags: strings,
  status: z.enum(['proposed', 'active', 'suspended', 'rejected']),
  sourceConversationId: nullableId,
  // Optional: backups written before schema v2 have no codeLanguage.
  codeLanguage: z.string().nullable().optional(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

const reviewState = z.enum(['new', 'learning', 'review', 'relearning']);
const nonNegative = z.number().nonnegative();

const reviewScheduleSchema: z.ZodType<ReviewSchedule> = z.object({
  state: reviewState,
  dueAt: timestamp,
  stability: nonNegative,
  stabilityFast: nonNegative,
  difficulty: nonNegative,
  scheduledDays: nonNegative,
  learningStep: z.number().int().nonnegative(),
  reps: z.number().int().nonnegative(),
  lapses: z.number().int().nonnegative(),
  lastReviewAt: nullableTimestamp,
});

const reviewItemSchema: z.ZodType<ReviewItem> = z.object({
  id,
  flashcardId: id,
  kind: z.enum(['forward', 'reverse', 'cloze']),
  ordinal: z.number().int().nonnegative(),
  state: reviewState,
  dueAt: timestamp,
  stability: nonNegative,
  stabilityFast: nonNegative,
  difficulty: nonNegative,
  scheduledDays: nonNegative,
  learningStep: z.number().int().nonnegative(),
  reps: z.number().int().nonnegative(),
  lapses: z.number().int().nonnegative(),
  lastReviewAt: nullableTimestamp,
  createdAt: timestamp,
  updatedAt: timestamp,
});

const reviewLogSchema: z.ZodType<ReviewLogEntry> = z.object({
  id,
  reviewItemId: id,
  flashcardId: id,
  rating: z.enum(['again', 'hard', 'good', 'easy']),
  reviewedAt: timestamp,
  durationMs: z.number().int().nonnegative().nullable(),
  elapsedDays: nonNegative,
  prior: reviewScheduleSchema,
  stateAfter: reviewState,
  dueAfter: timestamp,
  scheduledDaysAfter: nonNegative,
});

const srsSettingsSchema: z.ZodType<SrsSettingsRow> = z.object({
  id,
  desiredRetention: z.number().min(0.5).max(0.999),
  dailyNewLimit: z.number().int().nonnegative(),
  dailyReviewLimit: z.number().int().nonnegative(),
  maximumIntervalDays: z.number().int().positive(),
  updatedAt: timestamp,
});

const goalSchema: z.ZodType<Goal> = z.object({
  id,
  title: z.string(),
  description: z.string(),
  horizon: z.enum(['short', 'long']),
  status: z.enum(['proposed', 'active', 'done', 'archived']),
  source: memorySource,
  agentId: nullableId,
  dueDate: nullableTimestamp,
  createdAt: timestamp,
  updatedAt: timestamp,
});

const habitSchema: z.ZodType<Habit> = z.object({
  id,
  title: z.string(),
  agentId: nullableId,
  kind: z.enum(['conversation', 'flashcards']),
  targetMinutes: z.number().int().nonnegative(),
  isActive: z.boolean(),
  reminderTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .nullable(),
  createdAt: timestamp,
});

const activitySchema: z.ZodType<ActivityEntry> = z.object({
  id,
  type: z.enum(['conversation', 'review', 'habit']),
  refId: nullableId,
  minutes: z.number().nonnegative(),
  day,
  createdAt: timestamp,
});

const knowledgeTopicSchema: z.ZodType<KnowledgeTopic> = z.object({
  id,
  parentId: nullableId,
  name: z.string(),
  path: strings,
  mastery: z.number().int().min(0).max(100),
  nextReviewAt: nullableTimestamp,
  createdAt: timestamp,
  updatedAt: timestamp,
});

const knowledgeRatingSchema: z.ZodType<KnowledgeRating> = z.object({
  id,
  topicId: id,
  conversationId: nullableId,
  score: z.number().int().min(0).max(100),
  source: z.enum(['ai', 'user']),
  note: z.string(),
  createdAt: timestamp,
});

export const backupDataSchema = z.object({
  profile: z.array(profileSchema).max(1),
  aiProviders: z.array(providerSchema),
  agents: z.array(agentSchema),
  appSkills: z.array(skillSchema),
  appSkillVersions: z.array(skillVersionSchema),
  conversations: z.array(conversationSchema),
  messages: z.array(messageSchema),
  memoryItems: z.array(memorySchema),
  sessionFeedback: z.array(feedbackSchema),
  lessonPlans: z.array(lessonPlanSchema),
  decks: z.array(deckSchema),
  flashcards: z.array(flashcardSchema),
  // SRS tables (schema v2); default to empty so v1-era backups still import.
  reviewItems: z.array(reviewItemSchema).default([]),
  reviewLogs: z.array(reviewLogSchema).default([]),
  srsSettings: z.array(srsSettingsSchema).max(1).default([]),
  goals: z.array(goalSchema),
  habits: z.array(habitSchema),
  activity: z.array(activitySchema),
  // Knowledge map (schema v3); default to empty so older backups still import.
  knowledgeTopics: z.array(knowledgeTopicSchema).default([]),
  knowledgeRatings: z.array(knowledgeRatingSchema).default([]),
});

export const backupFileV1Schema = z.object({
  format: z.literal(BACKUP_FORMAT),
  formatVersion: z.literal(BACKUP_FORMAT_VERSION),
  schemaVersion: z.number().int().positive(),
  appVersion: z.string(),
  exportedAt: timestamp,
  data: backupDataSchema,
});

export type BackupData = z.infer<typeof backupDataSchema>;
export type BackupFileV1 = z.infer<typeof backupFileV1Schema>;
