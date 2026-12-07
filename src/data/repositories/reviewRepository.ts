import { and, asc, desc, eq, gte, inArray, lt, sql, type SQL } from 'drizzle-orm';

import type { NewEntity, ReviewRepository } from '@/domain/repositories';
import { DEFAULT_SRS_SETTINGS } from '@/domain/services/fsrsSettings';
import type { ReviewItem, ReviewLogEntry, SrsSettings } from '@/domain/types';

import type { DataContext } from '../context';
import { reviewItems, reviewLogs, srsSettings } from '../db/schema';
import { chunk, required } from './utils';

const SETTINGS_ROW_ID = 'default';

export function createReviewRepository({ db, newId, now }: DataContext): ReviewRepository {
  const getItem = async (id: string): Promise<ReviewItem | null> =>
    (await db.select().from(reviewItems).where(eq(reviewItems.id, id)).get()) ?? null;

  const getSettings = async (): Promise<SrsSettings> => {
    const row = await db.select().from(srsSettings).where(eq(srsSettings.id, SETTINGS_ROW_ID)).get();
    if (!row) return DEFAULT_SRS_SETTINGS;
    const { id: _id, ...settings } = row;
    return settings;
  };

  return {
    listItems(options) {
      const ids = options?.flashcardIds;
      if (ids && ids.length === 0) return Promise.resolve([]);
      return db
        .select()
        .from(reviewItems)
        .where(ids ? inArray(reviewItems.flashcardId, [...ids]) : undefined)
        .orderBy(asc(reviewItems.createdAt), asc(reviewItems.ordinal), sql`rowid`);
    },
    getItem,
    async createItems(inputs: readonly NewEntity<ReviewItem>[]) {
      const timestamp = now();
      const rows: ReviewItem[] = inputs.map((input) => ({ ...input, id: newId(), createdAt: timestamp, updatedAt: timestamp }));
      if (rows.length > 0) {
        db.transaction((tx) => {
          for (const part of chunk(rows, 50)) tx.insert(reviewItems).values(part).run();
        });
      }
      return rows;
    },
    async deleteItems(ids) {
      if (ids.length === 0) return;
      await db.delete(reviewItems).where(inArray(reviewItems.id, [...ids]));
    },
    async recordReview(itemId, schedule, logInput) {
      required(await getItem(itemId), 'ReviewItem', itemId);
      const log: ReviewLogEntry = { ...logInput, id: newId() };
      const updatedAt = now();
      db.transaction((tx) => {
        tx.update(reviewItems).set({ ...schedule, updatedAt }).where(eq(reviewItems.id, itemId)).run();
        tx.insert(reviewLogs).values(log).run();
      });
      return { item: required(await getItem(itemId), 'ReviewItem', itemId), log };
    },
    async revertReview(logId) {
      const log = required(await db.select().from(reviewLogs).where(eq(reviewLogs.id, logId)).get(), 'ReviewLog', logId);
      required(await getItem(log.reviewItemId), 'ReviewItem', log.reviewItemId);
      const updatedAt = now();
      db.transaction((tx) => {
        tx.update(reviewItems).set({ ...log.prior, updatedAt }).where(eq(reviewItems.id, log.reviewItemId)).run();
        tx.delete(reviewLogs).where(eq(reviewLogs.id, logId)).run();
      });
      return required(await getItem(log.reviewItemId), 'ReviewItem', log.reviewItemId);
    },
    listLogs(query) {
      const conditions: SQL[] = [];
      if (query?.since !== undefined) conditions.push(gte(reviewLogs.reviewedAt, query.since));
      if (query?.until !== undefined) conditions.push(lt(reviewLogs.reviewedAt, query.until));
      if (query?.reviewItemId !== undefined) conditions.push(eq(reviewLogs.reviewItemId, query.reviewItemId));
      if (query?.flashcardId !== undefined) conditions.push(eq(reviewLogs.flashcardId, query.flashcardId));
      return db
        .select()
        .from(reviewLogs)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(asc(reviewLogs.reviewedAt), sql`rowid`);
    },
    async lastLog() {
      return (await db.select().from(reviewLogs).orderBy(desc(reviewLogs.reviewedAt), sql`rowid DESC`).limit(1).get()) ?? null;
    },
    getSettings,
    async updateSettings(patch) {
      const current = await getSettings();
      const next = {
        desiredRetention: patch.desiredRetention ?? current.desiredRetention,
        dailyNewLimit: patch.dailyNewLimit ?? current.dailyNewLimit,
        dailyReviewLimit: patch.dailyReviewLimit ?? current.dailyReviewLimit,
        maximumIntervalDays: patch.maximumIntervalDays ?? current.maximumIntervalDays,
        updatedAt: now(),
      };
      await db
        .insert(srsSettings)
        .values({ id: SETTINGS_ROW_ID, ...next })
        .onConflictDoUpdate({ target: srsSettings.id, set: next });
      return next;
    },
  };
}
