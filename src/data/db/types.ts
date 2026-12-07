import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

import type * as schema from './schema';

export type DbSchema = typeof schema;

/**
 * Driver-agnostic Drizzle database. Both drivers we use are synchronous SQLite
 * drivers in Drizzle's terms — `ExpoSQLiteDatabase` (app) and
 * `BetterSQLite3Database` (Jest) — so repositories are written once against
 * this type. Queries are still awaited (`await db.select()…`), keeping the
 * repository API async; inside `db.transaction(cb)` the callback must be
 * synchronous and use `.run()` / `.all()` / `.get()`.
 */
export type AppDatabase = BaseSQLiteDatabase<'sync', unknown, DbSchema>;

/** Same shape as the `tx` argument of `AppDatabase.transaction`. */
export type AppTransaction = Parameters<Parameters<AppDatabase['transaction']>[0]>[0];
