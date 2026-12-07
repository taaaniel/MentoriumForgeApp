import { asc, eq } from 'drizzle-orm';

import type { GoalRepository, NewEntity, Patch } from '@/domain/repositories';
import type { Goal } from '@/domain/types';

import type { DataContext } from '../context';
import { goals } from '../db/schema';
import { cleanPatch, required } from './utils';

export function createGoalRepository({ db, newId, now }: DataContext): GoalRepository {
  const get = async (id: string): Promise<Goal | null> =>
    (await db.select().from(goals).where(eq(goals.id, id)).get()) ?? null;

  return {
    list: () => db.select().from(goals).orderBy(asc(goals.createdAt), asc(goals.id)),
    async create(input: NewEntity<Goal>) {
      const timestamp = now();
      const row: Goal = { ...input, id: newId(), createdAt: timestamp, updatedAt: timestamp };
      await db.insert(goals).values(row);
      return row;
    },
    async update(id: string, patch: Patch<Goal>) {
      required(await get(id), 'Goal', id);
      await db
        .update(goals)
        .set({ ...cleanPatch(patch), updatedAt: now() })
        .where(eq(goals.id, id));
      return required(await get(id), 'Goal', id);
    },
    async delete(id: string) {
      await db.delete(goals).where(eq(goals.id, id));
    },
  };
}
