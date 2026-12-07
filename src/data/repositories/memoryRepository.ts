import { and, desc, eq, inArray, isNull, type SQL } from 'drizzle-orm';

import type { MemoryQuery, MemoryRepository, NewEntity, Patch } from '@/domain/repositories';
import type { MemoryItem } from '@/domain/types';

import type { DataContext } from '../context';
import { memoryItems } from '../db/schema';
import { cleanPatch, required } from './utils';

function toWhere(query: MemoryQuery | undefined): SQL | undefined {
  if (!query) return undefined;
  const conditions: SQL[] = [];
  if (query.scope !== undefined) conditions.push(eq(memoryItems.scope, query.scope));
  // undefined → any agent; null → only items without an agent.
  if (query.agentId === null) conditions.push(isNull(memoryItems.agentId));
  else if (query.agentId !== undefined) conditions.push(eq(memoryItems.agentId, query.agentId));
  if (query.kinds) conditions.push(inArray(memoryItems.kind, [...query.kinds]));
  if (query.statuses) conditions.push(inArray(memoryItems.status, [...query.statuses]));
  return conditions.length > 0 ? and(...conditions) : undefined;
}

export function createMemoryRepository({ db, newId, now }: DataContext): MemoryRepository {
  const get = async (id: string): Promise<MemoryItem | null> =>
    (await db.select().from(memoryItems).where(eq(memoryItems.id, id)).get()) ?? null;

  return {
    /** Pinned first, then by importance, then most recently updated. */
    list: (query) =>
      db
        .select()
        .from(memoryItems)
        .where(toWhere(query))
        .orderBy(desc(memoryItems.pinned), desc(memoryItems.importance), desc(memoryItems.updatedAt)),
    get,
    async create(input: NewEntity<MemoryItem>) {
      const timestamp = now();
      const row: MemoryItem = { ...input, id: newId(), createdAt: timestamp, updatedAt: timestamp };
      await db.insert(memoryItems).values(row);
      return row;
    },
    async update(id: string, patch: Patch<MemoryItem>) {
      required(await get(id), 'MemoryItem', id);
      await db
        .update(memoryItems)
        .set({ ...cleanPatch(patch), updatedAt: now() })
        .where(eq(memoryItems.id, id));
      return required(await get(id), 'MemoryItem', id);
    },
    async delete(id: string) {
      await db.delete(memoryItems).where(eq(memoryItems.id, id));
    },
  };
}
