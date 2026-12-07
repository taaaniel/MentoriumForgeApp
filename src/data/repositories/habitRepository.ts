import { asc, eq } from 'drizzle-orm';

import type { HabitRepository } from '@/domain/repositories';
import type { Habit } from '@/domain/types';

import type { DataContext } from '../context';
import { habits } from '../db/schema';
import { cleanPatch, required } from './utils';

export function createHabitRepository({ db, newId, now }: DataContext): HabitRepository {
  const get = async (id: string): Promise<Habit | null> =>
    (await db.select().from(habits).where(eq(habits.id, id)).get()) ?? null;

  return {
    list: () => db.select().from(habits).orderBy(asc(habits.createdAt), asc(habits.id)),
    async create(input) {
      const row: Habit = { ...input, id: newId(), createdAt: now() };
      await db.insert(habits).values(row);
      return row;
    },
    async update(id, patch) {
      required(await get(id), 'Habit', id);
      const set = cleanPatch(patch);
      if (Object.keys(set).length > 0) {
        await db.update(habits).set(set).where(eq(habits.id, id));
      }
      return required(await get(id), 'Habit', id);
    },
  };
}
