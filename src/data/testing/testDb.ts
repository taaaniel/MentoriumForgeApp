/**
 * Test-only helpers: an in-memory better-sqlite3 database migrated with the SAME
 * generated migrations the app ships. Never import from app code.
 */
import path from 'node:path';

import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';

import type { Repositories } from '@/domain/repositories';

import type { DataDeps } from '../context';
import { createRepositories } from '../createRepositories';
import * as schema from '../db/schema';
import type { DbSchema } from '../db/types';

export const MIGRATIONS_FOLDER = path.resolve(__dirname, '../db/migrations');

export function createTestDatabase(): BetterSQLite3Database<DbSchema> & { $client: Database.Database } {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  return db;
}

/** Ids `id-1`, `id-2`, … and a clock advancing one second per call from 2026-01-01T00:00:00Z. */
export function createDeterministicDeps(): DataDeps {
  let idCounter = 0;
  let tick = 0;
  const start = Date.UTC(2026, 0, 1);
  return {
    newId: () => `id-${++idCounter}`,
    now: () => new Date(start + tick++ * 1000).toISOString(),
  };
}

export function createTestRepositories(): {
  db: ReturnType<typeof createTestDatabase>;
  repos: Repositories;
  deps: DataDeps;
} {
  const db = createTestDatabase();
  const deps = createDeterministicDeps();
  return { db, repos: createRepositories(db, deps), deps };
}
