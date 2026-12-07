import { asc, eq, sql } from 'drizzle-orm';

import type { MessageRepository } from '@/domain/repositories';
import type { Message } from '@/domain/types';

import type { DataContext } from '../context';
import { messages } from '../db/schema';
import { cleanPatch, required } from './utils';

export function createMessageRepository({ db, newId, now }: DataContext): MessageRepository {
  const get = async (id: string): Promise<Message | null> =>
    (await db.select().from(messages).where(eq(messages.id, id)).get()) ?? null;

  return {
    /** Chronological; insertion order (rowid) breaks timestamp ties. */
    listByConversation: (conversationId: string) =>
      db
        .select()
        .from(messages)
        .where(eq(messages.conversationId, conversationId))
        .orderBy(asc(messages.createdAt), asc(sql`rowid`)),
    async append(input: Omit<Message, 'id' | 'createdAt'>) {
      const row: Message = { ...input, id: newId(), createdAt: now() };
      await db.insert(messages).values(row);
      return row;
    },
    async update(id, patch) {
      required(await get(id), 'Message', id);
      const set = cleanPatch(patch);
      if (Object.keys(set).length > 0) {
        await db.update(messages).set(set).where(eq(messages.id, id));
      }
      return required(await get(id), 'Message', id);
    },
  };
}
