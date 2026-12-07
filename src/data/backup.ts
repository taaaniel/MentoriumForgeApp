/**
 * Backup export / validation / import (data part of Etap 6).
 *
 * The backup contains every table of the local database. It never contains
 * secrets: API keys live only in SecureStore (KeyVault), not in SQLite, and the
 * schema strips unknown keys on validation. Sharing / file IO is the caller's job.
 */
import { sql } from 'drizzle-orm';
import type { SQLiteTable } from 'drizzle-orm/sqlite-core';

import {
  BACKUP_FORMAT,
  BACKUP_FORMAT_VERSION,
  type BackupData,
  type BackupFileV1,
  backupFileV1Schema,
} from './backupSchema';
import * as t from './db/schema';
import { SCHEMA_VERSION } from './db/schemaVersion';
import type { AppDatabase, AppTransaction } from './db/types';
import { chunk } from './repositories/utils';

export { BACKUP_FORMAT, BACKUP_FORMAT_VERSION, backupFileV1Schema };
export type { BackupData, BackupFileV1 };

/** Insert order (parents before children); deletion uses the reverse. */
const TABLES = [
  ['profile', t.profile],
  ['aiProviders', t.aiProviders],
  ['agents', t.agents],
  ['appSkills', t.appSkills],
  ['appSkillVersions', t.appSkillVersions],
  ['conversations', t.conversations],
  ['messages', t.messages],
  ['memoryItems', t.memoryItems],
  ['sessionFeedback', t.sessionFeedback],
  ['lessonPlans', t.lessonPlans],
  ['decks', t.decks],
  ['flashcards', t.flashcards],
  ['reviewItems', t.reviewItems],
  ['reviewLogs', t.reviewLogs],
  ['srsSettings', t.srsSettings],
  ['goals', t.goals],
  ['habits', t.habits],
  ['activity', t.activity],
  ['knowledgeTopics', t.knowledgeTopics],
  ['knowledgeRatings', t.knowledgeRatings],
] as const satisfies readonly (readonly [keyof BackupData, SQLiteTable])[];

export interface ExportBackupOptions {
  /** App version string (e.g. from expo-constants) recorded in the file. */
  readonly appVersion: string;
  readonly now?: () => string;
}

/**
 * Reads every table in insertion (rowid) order. Takes the database rather than
 * `Repositories` because the repository ports do not expose full listings
 * (e.g. all messages, skill history, consumed lesson plans).
 */
export async function exportBackup(db: AppDatabase, options: ExportBackupOptions): Promise<BackupFileV1> {
  const read = <T extends SQLiteTable>(table: T) => db.select().from(table).orderBy(sql`rowid`).all();
  const data: BackupData = {
    profile: read(t.profile),
    aiProviders: read(t.aiProviders),
    agents: read(t.agents),
    appSkills: read(t.appSkills),
    appSkillVersions: read(t.appSkillVersions),
    conversations: read(t.conversations),
    messages: read(t.messages),
    memoryItems: read(t.memoryItems),
    sessionFeedback: read(t.sessionFeedback),
    lessonPlans: read(t.lessonPlans),
    decks: read(t.decks),
    flashcards: read(t.flashcards),
    reviewItems: read(t.reviewItems),
    reviewLogs: read(t.reviewLogs),
    srsSettings: read(t.srsSettings),
    goals: read(t.goals),
    habits: read(t.habits),
    activity: read(t.activity),
    knowledgeTopics: read(t.knowledgeTopics),
    knowledgeRatings: read(t.knowledgeRatings),
  };
  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    appVersion: options.appVersion,
    exportedAt: (options.now ?? (() => new Date().toISOString()))(),
    data,
  };
}

export type BackupValidationResult =
  | { readonly ok: true; readonly backup: BackupFileV1 }
  | { readonly ok: false; readonly error: string };

/** Validates untrusted JSON (already parsed) against the v1 backup schema. */
export function validateBackup(json: unknown): BackupValidationResult {
  const parsed = backupFileV1Schema.safeParse(json);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const where = issue && issue.path.length > 0 ? ` at ${issue.path.join('.')}` : '';
    return { ok: false, error: `Invalid backup${where}: ${issue?.message ?? 'unknown error'}` };
  }
  if (parsed.data.schemaVersion > SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Backup schema version ${parsed.data.schemaVersion} is newer than this app (${SCHEMA_VERSION}). Update the app first.`,
    };
  }
  return { ok: true, backup: parsed.data };
}

export interface ImportBackupOptions {
  /** Only 'replace' is supported: wipe all tables, then insert the backup. */
  readonly mode: 'replace';
}

/** Orders topics so every parent is inserted before its children (shallow paths first). */
function sortTopics(topics: BackupData['knowledgeTopics']): BackupData['knowledgeTopics'] {
  return [...topics].sort((a, b) => a.path.length - b.path.length);
}

/** Orders decks so every parent is inserted before its children. */
function sortDecks(decks: BackupData['decks']): BackupData['decks'] {
  const byId = new Map(decks.map((deck) => [deck.id, deck]));
  const done = new Set<string>();
  const out: BackupData['decks'] = [];
  const visit = (deck: BackupData['decks'][number], seen: Set<string>) => {
    if (done.has(deck.id)) return;
    if (seen.has(deck.id)) throw new Error(`Invalid backup: deck cycle at ${deck.id}`);
    seen.add(deck.id);
    const parent = deck.parentId ? byId.get(deck.parentId) : undefined;
    if (parent) visit(parent, seen);
    done.add(deck.id);
    out.push(deck);
  };
  for (const deck of decks) visit(deck, new Set());
  return out;
}

function insertRows(tx: AppTransaction, table: SQLiteTable, rows: readonly object[]): void {
  if (rows.length === 0) return;
  const columns = Object.keys(rows[0] ?? {}).length || 1;
  // Stay well under SQLite's bound-parameter limit.
  const size = Math.max(1, Math.floor(900 / columns));
  for (const part of chunk(rows, size)) {
    tx.insert(table).values(part).run();
  }
}

/**
 * Replaces ALL local data with the backup in one transaction (all or nothing).
 * Call `validateBackup` first; the schema version is re-checked here.
 */
export async function importBackup(
  db: AppDatabase,
  backup: BackupFileV1,
  options: ImportBackupOptions,
): Promise<void> {
  if (options.mode !== 'replace') throw new Error(`Unsupported import mode: ${String(options.mode)}`);
  if (backup.schemaVersion > SCHEMA_VERSION) {
    throw new Error(`Backup schema version ${backup.schemaVersion} is newer than this app (${SCHEMA_VERSION}).`);
  }
  const data: BackupData = {
    ...backup.data,
    decks: sortDecks(backup.data.decks),
    knowledgeTopics: sortTopics(backup.data.knowledgeTopics),
    // Older backups have no codeLanguage → store null explicitly.
    flashcards: backup.data.flashcards.map((card) => ({ ...card, codeLanguage: card.codeLanguage ?? null })),
  };
  db.transaction((tx) => {
    for (const [, table] of [...TABLES].reverse()) tx.delete(table).run();
    for (const [key, table] of TABLES) insertRows(tx, table, data[key]);
  });
}
