import { and, asc, eq, inArray, type SQL } from 'drizzle-orm';

import type { FlashcardRepository, NewEntity, Patch } from '@/domain/repositories';
import type { Deck, Flashcard } from '@/domain/types';

import type { DataContext } from '../context';
import { decks, flashcards } from '../db/schema';
import { cleanPatch, required } from './utils';

export function createFlashcardRepository({ db, newId, now }: DataContext): FlashcardRepository {
  const toDomain = (row: typeof flashcards.$inferSelect): Flashcard => row;
  const get = async (id: string): Promise<Flashcard | null> => {
    const row = await db.select().from(flashcards).where(eq(flashcards.id, id)).get();
    return row ? toDomain(row) : null;
  };
  const getDeck = async (id: string): Promise<Deck | null> =>
    (await db.select().from(decks).where(eq(decks.id, id)).get()) ?? null;

  return {
    listDecks: () => db.select().from(decks).orderBy(asc(decks.createdAt), asc(decks.name)),
    async createDeck(input: Omit<Deck, 'id' | 'createdAt'>) {
      const row: Deck = { ...input, id: newId(), createdAt: now() };
      await db.insert(decks).values(row);
      return row;
    },
    list(options) {
      const conditions: SQL[] = [];
      if (options?.deckId !== undefined) conditions.push(eq(flashcards.deckId, options.deckId));
      if (options?.statuses) conditions.push(inArray(flashcards.status, [...options.statuses]));
      return db
        .select()
        .from(flashcards)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(asc(flashcards.createdAt), asc(flashcards.id));
    },
    get,
    async updateDeck(id, patch) {
      required(await getDeck(id), 'Deck', id);
      const clean = cleanPatch(patch);
      if (Object.keys(clean).length > 0) await db.update(decks).set(clean).where(eq(decks.id, id));
      return required(await getDeck(id), 'Deck', id);
    },
    async deleteDeck(id) {
      await db.delete(decks).where(eq(decks.id, id));
    },
    async create(input: NewEntity<Flashcard>) {
      const timestamp = now();
      const row: Flashcard = {
        ...input,
        codeLanguage: input.codeLanguage ?? null,
        id: newId(),
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      await db.insert(flashcards).values(row);
      return row;
    },
    async update(id: string, patch: Patch<Flashcard>) {
      required(await get(id), 'Flashcard', id);
      await db
        .update(flashcards)
        .set({ ...cleanPatch(patch), updatedAt: now() })
        .where(eq(flashcards.id, id));
      return required(await get(id), 'Flashcard', id);
    },
    async delete(id: string) {
      await db.delete(flashcards).where(eq(flashcards.id, id));
    },
  };
}
