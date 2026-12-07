import { desc, eq, getTableColumns } from 'drizzle-orm';

import type { FeedbackRepository, NewEntity } from '@/domain/repositories';
import type { SessionFeedback } from '@/domain/types';

import type { DataContext } from '../context';
import { conversations, sessionFeedback } from '../db/schema';
import { cleanPatch, required } from './utils';

export function createFeedbackRepository({ db, newId, now }: DataContext): FeedbackRepository {
  const get = async (id: string): Promise<SessionFeedback | null> =>
    (await db.select().from(sessionFeedback).where(eq(sessionFeedback.id, id)).get()) ?? null;

  return {
    async getByConversation(conversationId: string) {
      return (
        (await db
          .select()
          .from(sessionFeedback)
          .where(eq(sessionFeedback.conversationId, conversationId))
          .get()) ?? null
      );
    },
    /** Newest first; `agentId` filters through the owning conversation. */
    async listRecent({ agentId, limit }) {
      if (agentId === undefined) {
        return db.select().from(sessionFeedback).orderBy(desc(sessionFeedback.createdAt)).limit(limit);
      }
      return db
        .select(getTableColumns(sessionFeedback))
        .from(sessionFeedback)
        .innerJoin(conversations, eq(conversations.id, sessionFeedback.conversationId))
        .where(eq(conversations.agentId, agentId))
        .orderBy(desc(sessionFeedback.createdAt))
        .limit(limit);
    },
    async create(input: NewEntity<SessionFeedback>) {
      const timestamp = now();
      const row: SessionFeedback = { ...input, id: newId(), createdAt: timestamp, updatedAt: timestamp };
      await db.insert(sessionFeedback).values(row);
      return row;
    },
    /** Only edited / userComment / decisions are mutable; `original` stays immutable. */
    async update(id, patch) {
      required(await get(id), 'SessionFeedback', id);
      const { edited, userComment, decisions } = patch;
      await db
        .update(sessionFeedback)
        .set({ ...cleanPatch({ edited, userComment, decisions }), updatedAt: now() })
        .where(eq(sessionFeedback.id, id));
      return required(await get(id), 'SessionFeedback', id);
    },
  };
}
