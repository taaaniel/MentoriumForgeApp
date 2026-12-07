/**
 * App database bootstrap (expo-sqlite). Not imported by tests — they open an
 * in-memory better-sqlite3 database instead (see src/data/testing/testDb.ts).
 */
import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { openDatabaseSync } from 'expo-sqlite';

import migrations from './migrations/migrations';
import * as schema from './schema';
import type { DbSchema } from './types';

export const DATABASE_NAME = 'mentorium.db';

export type ExpoAppDatabase = ExpoSQLiteDatabase<DbSchema>;

/** Opens (or creates) the local database with WAL journaling and FK enforcement. */
export async function openDatabase(name: string = DATABASE_NAME): Promise<ExpoAppDatabase> {
  const sqlite = openDatabaseSync(name);
  await sqlite.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  return drizzle(sqlite, { schema });
}

/**
 * Applies pending generated migrations (idempotent; Drizzle tracks applied ones in
 * `__drizzle_migrations`). Never drops user data.
 */
export async function migrateDatabase(db: ExpoAppDatabase): Promise<void> {
  await migrate(db, migrations);
}
