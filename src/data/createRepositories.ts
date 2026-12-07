import { randomUUID } from 'expo-crypto';

import type { Repositories } from '@/domain/repositories';

import type { DataContext, DataDeps } from './context';
import type { AppDatabase } from './db/types';
import {
  createActivityRepository,
  createAgentRepository,
  createConversationRepository,
  createFeedbackRepository,
  createFlashcardRepository,
  createGoalRepository,
  createHabitRepository,
  createKnowledgeRepository,
  createLessonPlanRepository,
  createMemoryRepository,
  createMessageRepository,
  createProfileRepository,
  createProviderRepository,
  createReviewRepository,
  createSkillRepository,
} from './repositories';

export const defaultDataDeps: DataDeps = {
  newId: () => randomUUID(),
  now: () => new Date().toISOString(),
};

/**
 * Builds every repository over one database. Works with the expo-sqlite database
 * from `openDatabase()` and with a better-sqlite3 database in tests.
 */
export function createRepositories(db: AppDatabase, deps: Partial<DataDeps> = {}): Repositories {
  const ctx: DataContext = { db, ...defaultDataDeps, ...deps };
  return {
    profile: createProfileRepository(ctx),
    providers: createProviderRepository(ctx),
    agents: createAgentRepository(ctx),
    skills: createSkillRepository(ctx),
    conversations: createConversationRepository(ctx),
    messages: createMessageRepository(ctx),
    memory: createMemoryRepository(ctx),
    feedback: createFeedbackRepository(ctx),
    lessonPlans: createLessonPlanRepository(ctx),
    flashcards: createFlashcardRepository(ctx),
    reviews: createReviewRepository(ctx),
    goals: createGoalRepository(ctx),
    habits: createHabitRepository(ctx),
    activity: createActivityRepository(ctx),
    knowledge: createKnowledgeRepository(ctx),
  };
}
