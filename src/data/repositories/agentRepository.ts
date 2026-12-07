import { and, asc, eq, isNull } from 'drizzle-orm';

import type { AgentRepository, NewEntity, Patch } from '@/domain/repositories';
import type { Agent } from '@/domain/types';

import type { DataContext } from '../context';
import { agents, memoryItems } from '../db/schema';
import { cleanPatch, required } from './utils';

export function createAgentRepository({ db, newId, now }: DataContext): AgentRepository {
  const get = async (id: string): Promise<Agent | null> =>
    (await db.select().from(agents).where(eq(agents.id, id)).get()) ?? null;

  return {
    list: (options) =>
      db
        .select()
        .from(agents)
        .where(options?.includeArchived ? undefined : isNull(agents.archivedAt))
        .orderBy(asc(agents.createdAt)),
    get,
    async create(input: NewEntity<Agent>) {
      const timestamp = now();
      const row: Agent = { ...input, id: newId(), createdAt: timestamp, updatedAt: timestamp };
      await db.insert(agents).values(row);
      return row;
    },
    async update(id: string, patch: Patch<Agent>) {
      required(await get(id), 'Agent', id);
      await db
        .update(agents)
        .set({ ...cleanPatch(patch), updatedAt: now() })
        .where(eq(agents.id, id));
      return required(await get(id), 'Agent', id);
    },
    async archive(id: string) {
      required(await get(id), 'Agent', id);
      const timestamp = now();
      await db.update(agents).set({ archivedAt: timestamp, updatedAt: timestamp }).where(eq(agents.id, id));
    },
    async delete(id: string) {
      // Lesson plans cascade (FK); goals/habits get agentId = null (FK);
      // conversations are kept (no FK). Agent-scoped memory is removed here.
      db.transaction((tx) => {
        tx.delete(memoryItems)
          .where(and(eq(memoryItems.scope, 'agent'), eq(memoryItems.agentId, id)))
          .run();
        tx.delete(agents).where(eq(agents.id, id)).run();
      });
    },
  };
}
