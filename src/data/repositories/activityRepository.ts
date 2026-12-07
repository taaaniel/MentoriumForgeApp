import { and, asc, gte, lte } from 'drizzle-orm';

import type { ActivityRepository } from '@/domain/repositories';
import type { ActivityEntry } from '@/domain/types';

import type { DataContext } from '../context';
import { activity } from '../db/schema';

export function createActivityRepository({ db, newId, now }: DataContext): ActivityRepository {
  return {
    async log(input) {
      const row: ActivityEntry = { ...input, id: newId(), createdAt: now() };
      await db.insert(activity).values(row);
      return row;
    },
    /** Inclusive day range ('YYYY-MM-DD' compares lexicographically). */
    listBetween: (fromDay: string, toDay: string) =>
      db
        .select()
        .from(activity)
        .where(and(gte(activity.day, fromDay), lte(activity.day, toDay)))
        .orderBy(asc(activity.day), asc(activity.createdAt)),
  };
}
