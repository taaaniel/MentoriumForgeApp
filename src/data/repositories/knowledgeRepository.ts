import { and, asc, eq, inArray } from 'drizzle-orm';

import type { KnowledgeRepository } from '@/domain/repositories';
import type { KnowledgeRating, KnowledgeTopic } from '@/domain/types';

import type { DataContext } from '../context';
import { knowledgeRatings, knowledgeTopics } from '../db/schema';
import { cleanPatch, required } from './utils';

const keyOf = (path: readonly string[]): string => path.map((p) => p.trim().toLowerCase()).join('\u0000');

export function createKnowledgeRepository({ db, newId, now }: DataContext): KnowledgeRepository {
  const listTopics = async (): Promise<KnowledgeTopic[]> =>
    db.select().from(knowledgeTopics).orderBy(asc(knowledgeTopics.createdAt), asc(knowledgeTopics.id));
  const getTopic = async (id: string): Promise<KnowledgeTopic | null> =>
    (await db.select().from(knowledgeTopics).where(eq(knowledgeTopics.id, id)).get()) ?? null;

  return {
    listTopics,
    getTopic,
    async upsertPath(path) {
      const clean = path.map((p) => p.trim()).filter((p) => p !== '');
      if (clean.length === 0) throw new Error('Knowledge path must not be empty');
      const existing = new Map((await listTopics()).map((t) => [keyOf(t.path), t]));
      let parent = null as KnowledgeTopic | null;
      for (let i = 0; i < clean.length; i += 1) {
        const sub = clean.slice(0, i + 1);
        let found: KnowledgeTopic | undefined = existing.get(keyOf(sub));
        if (!found) {
          const ts = now();
          found = { id: newId(), parentId: parent?.id ?? null, name: sub[i] ?? '', path: sub, mastery: 0, nextReviewAt: null, createdAt: ts, updatedAt: ts };
          await db.insert(knowledgeTopics).values(found);
        }
        parent = found;
      }
      return required(parent, 'KnowledgeTopic', clean.join(' > '));
    },
    async updateTopic(id, patch) {
      required(await getTopic(id), 'KnowledgeTopic', id);
      const set = cleanPatch(patch);
      await db.update(knowledgeTopics).set({ ...set, updatedAt: now() }).where(eq(knowledgeTopics.id, id));
      return required(await getTopic(id), 'KnowledgeTopic', id);
    },
    async deleteTopic(id) {
      const all = await listTopics();
      const doomed = new Set<string>([id]);
      let grew = true;
      while (grew) {
        grew = false;
        for (const t of all) {
          if (t.parentId && doomed.has(t.parentId) && !doomed.has(t.id)) {
            doomed.add(t.id);
            grew = true;
          }
        }
      }
      // FK cascades handle ratings/children; explicit for clarity and FK-off safety.
      const ids = [...doomed];
      await db.delete(knowledgeRatings).where(inArray(knowledgeRatings.topicId, ids));
      await db.delete(knowledgeTopics).where(inArray(knowledgeTopics.id, ids));
    },
    async addRating(input) {
      required(await getTopic(input.topicId), 'KnowledgeTopic', input.topicId);
      const row: KnowledgeRating = { ...input, id: newId(), createdAt: now() };
      await db.insert(knowledgeRatings).values(row);
      return row;
    },
    async listRatings(topicId) {
      return db
        .select()
        .from(knowledgeRatings)
        .where(and(eq(knowledgeRatings.topicId, topicId)))
        .orderBy(asc(knowledgeRatings.createdAt), asc(knowledgeRatings.id));
    },
  };
}
