import type { AppDatabase } from './db/types';

/** Injectable sources of ids and timestamps (deterministic in tests). */
export interface DataDeps {
  readonly newId: () => string;
  /** ISO-8601 UTC timestamp. */
  readonly now: () => string;
}

/**
 * Everything a repository needs. Repositories never open the database or touch
 * expo-* modules themselves, so the same code runs on expo-sqlite and
 * better-sqlite3.
 */
export interface DataContext extends DataDeps {
  readonly db: AppDatabase;
}
