import { and, desc, eq } from 'drizzle-orm';

import type { ConversationRepository } from '@/domain/repositories';
import type { Conversation } from '@/domain/types';

import type { DataContext } from '../context';
import { conversations } from '../db/schema';
import { cleanPatch, required } from './utils';

export function createConversationRepository({ db, newId }: DataContext): ConversationRepository {
  const get = async (id: string): Promise<Conversation | null> =>
    (await db.select().from(conversations).where(eq(conversations.id, id)).get()) ?? null;

  return {
    /** Newest first. */
    async list(options) {
      const query = db
        .select()
        .from(conversations)
        .where(options?.agentId ? eq(conversations.agentId, options.agentId) : undefined)
        .orderBy(desc(conversations.startedAt));
      return options?.limit !== undefined ? query.limit(options.limit) : query;
    },
    get,
    async findActive(agentId: string) {
      return (
        (await db
          .select()
          .from(conversations)
          .where(and(eq(conversations.agentId, agentId), eq(conversations.status, 'active')))
          .orderBy(desc(conversations.startedAt))
          .limit(1)
          .get()) ?? null
      );
    },
    async create(input: Omit<Conversation, 'id'>) {
      const row: Conversation = { ...input, id: newId() };
      await db.insert(conversations).values(row);
      return row;
    },
    async update(id: string, patch: Partial<Omit<Conversation, 'id'>>) {
      required(await get(id), 'Conversation', id);
      const set = cleanPatch(patch);
      if (Object.keys(set).length > 0) {
        await db.update(conversations).set(set).where(eq(conversations.id, id));
      }
      return required(await get(id), 'Conversation', id);
    },
    async delete(id: string) {
      // Messages, feedback and conversation-scoped memory cascade (FK).
      await db.delete(conversations).where(eq(conversations.id, id));
    },
  };
}
