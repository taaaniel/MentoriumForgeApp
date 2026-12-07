/** @jest-environment node */
import fs from 'node:fs';
import path from 'node:path';

import { migrate } from 'drizzle-orm/better-sqlite3/migrator';

import { MIGRATIONS_FOLDER, createTestDatabase } from '../testing/testDb';
import { SCHEMA_VERSION } from './schemaVersion';

interface Journal {
  entries: { idx: number; tag: string }[];
}

describe('generated migrations', () => {
  it('apply cleanly to an empty database and create every table', () => {
    const db = createTestDatabase();
    const tables = db.$client
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
      .all()
      .map((row) => (row as { name: string }).name);
    expect(tables).toEqual([
      '__drizzle_migrations',
      'activity',
      'agents',
      'ai_providers',
      'app_skill_versions',
      'app_skills',
      'conversations',
      'decks',
      'flashcards',
      'goals',
      'habits',
      'knowledge_ratings',
      'knowledge_topics',
      'lesson_plans',
      'memory_items',
      'messages',
      'profile',
      'review_items',
      'review_logs',
      'session_feedback',
      'srs_settings',
    ]);
  });

  it('are idempotent (re-running the migrator is a no-op)', () => {
    const db = createTestDatabase();
    const count = () => (db.$client.prepare('SELECT COUNT(*) AS n FROM __drizzle_migrations').get() as { n: number }).n;
    const before = count();
    // createTestDatabase already migrated; run the same folder again on the same db.
    migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
    expect(count()).toBe(before);
  });

  it('SCHEMA_VERSION matches the number of generated migrations', () => {
    const journal = JSON.parse(
      fs.readFileSync(path.join(MIGRATIONS_FOLDER, 'meta/_journal.json'), 'utf8'),
    ) as Journal;
    expect(journal.entries).toHaveLength(SCHEMA_VERSION);
    const expoIndex = fs.readFileSync(path.join(MIGRATIONS_FOLDER, 'migrations.js'), 'utf8');
    for (const entry of journal.entries) expect(expoIndex).toContain(`./${entry.tag}.sql`);
  });

  it('enables foreign keys', () => {
    const db = createTestDatabase();
    expect(db.$client.pragma('foreign_keys', { simple: true })).toBe(1);
  });
});
