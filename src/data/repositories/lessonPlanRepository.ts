import { and, desc, eq, isNull } from 'drizzle-orm';

import type { LessonPlanRepository } from '@/domain/repositories';
import type { LessonPlan } from '@/domain/types';

import type { DataContext } from '../context';
import { lessonPlans } from '../db/schema';
import { cleanPatch, required } from './utils';

export function createLessonPlanRepository({ db, newId, now }: DataContext): LessonPlanRepository {
  const get = async (id: string): Promise<LessonPlan | null> =>
    (await db.select().from(lessonPlans).where(eq(lessonPlans.id, id)).get()) ?? null;

  return {
    get,
    async getPending(agentId: string) {
      return (
        (await db
          .select()
          .from(lessonPlans)
          .where(and(eq(lessonPlans.agentId, agentId), isNull(lessonPlans.consumedAt)))
          .orderBy(desc(lessonPlans.createdAt))
          .limit(1)
          .get()) ?? null
      );
    },
    async create(input) {
      const row: LessonPlan = { ...input, id: newId(), createdAt: now() };
      await db.insert(lessonPlans).values(row);
      return row;
    },
    async update(id, patch) {
      required(await get(id), 'LessonPlan', id);
      const set = cleanPatch(patch);
      if (Object.keys(set).length > 0) {
        await db.update(lessonPlans).set(set).where(eq(lessonPlans.id, id));
      }
      return required(await get(id), 'LessonPlan', id);
    },
  };
}
