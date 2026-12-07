import { asc, desc, eq, ne } from 'drizzle-orm';

import type { NewEntity, Patch, ProviderRepository } from '@/domain/repositories';
import type { AiProviderConfig } from '@/domain/types';

import type { DataContext } from '../context';
import { aiProviders } from '../db/schema';
import type { AppTransaction } from '../db/types';
import { cleanPatch, required } from './utils';

/** Clears the default flag on every provider except `keepId`. */
function clearOtherDefaults(tx: AppTransaction, keepId: string): void {
  tx.update(aiProviders).set({ isDefault: false }).where(ne(aiProviders.id, keepId)).run();
}

export function createProviderRepository({ db, newId, now }: DataContext): ProviderRepository {
  const get = async (id: string): Promise<AiProviderConfig | null> =>
    (await db.select().from(aiProviders).where(eq(aiProviders.id, id)).get()) ?? null;

  return {
    list: () => db.select().from(aiProviders).orderBy(desc(aiProviders.isDefault), asc(aiProviders.createdAt)),
    get,
    async getDefault() {
      return (await db.select().from(aiProviders).where(eq(aiProviders.isDefault, true)).get()) ?? null;
    },
    async create(input: NewEntity<AiProviderConfig>) {
      const timestamp = now();
      const row: AiProviderConfig = { ...input, id: newId(), createdAt: timestamp, updatedAt: timestamp };
      db.transaction((tx) => {
        if (row.isDefault) clearOtherDefaults(tx, row.id);
        tx.insert(aiProviders).values(row).run();
      });
      return row;
    },
    async update(id: string, patch: Patch<AiProviderConfig>) {
      required(await get(id), 'AiProviderConfig', id);
      const set = { ...cleanPatch(patch), updatedAt: now() };
      db.transaction((tx) => {
        if (set.isDefault === true) clearOtherDefaults(tx, id);
        tx.update(aiProviders).set(set).where(eq(aiProviders.id, id)).run();
      });
      return required(await get(id), 'AiProviderConfig', id);
    },
    async setDefault(id: string) {
      required(await get(id), 'AiProviderConfig', id);
      const timestamp = now();
      db.transaction((tx) => {
        clearOtherDefaults(tx, id);
        tx.update(aiProviders).set({ isDefault: true, updatedAt: timestamp }).where(eq(aiProviders.id, id)).run();
      });
    },
    async delete(id: string) {
      await db.delete(aiProviders).where(eq(aiProviders.id, id));
    },
  };
}
