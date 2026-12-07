/**
 * Data schema version = number of applied Drizzle migrations
 * (entries in migrations/meta/_journal.json). Bump together with every new
 * migration; a unit test keeps the two in sync. Stored in backups so a newer
 * backup is never imported into an older app.
 */
export const SCHEMA_VERSION = 3;
