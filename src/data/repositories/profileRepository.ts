import { eq } from 'drizzle-orm';

import type { NewEntity, Patch, ProfileRepository } from '@/domain/repositories';
import type { Profile } from '@/domain/types';

import type { DataContext } from '../context';
import { profile } from '../db/schema';
import { cleanPatch, required } from './utils';

/** Single-row table: there is at most one profile. */
export function createProfileRepository({ db, newId, now }: DataContext): ProfileRepository {
  const get = async (): Promise<Profile | null> => (await db.select().from(profile).limit(1).get()) ?? null;

  return {
    get,
    async upsert(input: NewEntity<Profile>) {
      const existing = await get();
      const timestamp = now();
      if (existing) {
        await db
          .update(profile)
          .set({ ...cleanPatch(input), updatedAt: timestamp })
          .where(eq(profile.id, existing.id));
        return required(await get(), 'Profile', existing.id);
      }
      const row: Profile = {
        ...input,
        id: newId(),
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      await db.insert(profile).values(row);
      return row;
    },
    async update(patch: Patch<Profile>) {
      const existing = required(await get(), 'Profile', 'singleton');
      await db
        .update(profile)
        .set({ ...cleanPatch(patch), updatedAt: now() })
        .where(eq(profile.id, existing.id));
      return required(await get(), 'Profile', existing.id);
    },
  };
}
