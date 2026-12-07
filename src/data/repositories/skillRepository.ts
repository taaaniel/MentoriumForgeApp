import { asc, desc, eq } from 'drizzle-orm';

import type { NewEntity, Patch, SkillRepository } from '@/domain/repositories';
import type { AppSkill } from '@/domain/types';

import type { DataContext } from '../context';
import { appSkills, appSkillVersions } from '../db/schema';
import { cleanPatch, required } from './utils';

type SkillVersionRow = typeof appSkillVersions.$inferSelect;

function versionToSkill(row: SkillVersionRow): AppSkill {
  return {
    id: row.skillId,
    slug: row.slug,
    name: row.name,
    description: row.description,
    instructions: row.instructions,
    metadata: row.metadata,
    version: row.version,
    isActive: row.isActive,
    builtIn: row.builtIn,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function createSkillRepository({ db, newId, now }: DataContext): SkillRepository {
  const get = async (id: string): Promise<AppSkill | null> =>
    (await db.select().from(appSkills).where(eq(appSkills.id, id)).get()) ?? null;

  return {
    list: (options) =>
      db
        .select()
        .from(appSkills)
        .where(options?.activeOnly ? eq(appSkills.isActive, true) : undefined)
        .orderBy(asc(appSkills.name)),
    get,
    async getBySlug(slug: string) {
      return (await db.select().from(appSkills).where(eq(appSkills.slug, slug)).get()) ?? null;
    },
    async create(input: NewEntity<AppSkill>) {
      const timestamp = now();
      const row: AppSkill = { ...input, id: newId(), createdAt: timestamp, updatedAt: timestamp };
      await db.insert(appSkills).values(row);
      return row;
    },
    /** Snapshots the current row into app_skill_versions, then writes version + 1. */
    async update(id: string, patch: Patch<AppSkill>) {
      const current = required(await get(id), 'AppSkill', id);
      const timestamp = now();
      const { version: _ignored, ...fields } = cleanPatch(patch);
      db.transaction((tx) => {
        tx.insert(appSkillVersions)
          .values({ ...current, id: newId(), skillId: current.id, supersededAt: timestamp })
          .run();
        tx.update(appSkills)
          .set({ ...fields, version: current.version + 1, updatedAt: timestamp })
          .where(eq(appSkills.id, id))
          .run();
      });
      return required(await get(id), 'AppSkill', id);
    },
    /** Current version followed by previous versions, newest first. */
    async history(id: string) {
      const current = await get(id);
      if (!current) return [];
      const previous = await db
        .select()
        .from(appSkillVersions)
        .where(eq(appSkillVersions.skillId, id))
        .orderBy(desc(appSkillVersions.version));
      return [current, ...previous.map(versionToSkill)];
    },
    async delete(id: string) {
      // Version history cascades (FK).
      await db.delete(appSkills).where(eq(appSkills.id, id));
    },
  };
}
