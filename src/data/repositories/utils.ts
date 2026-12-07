import { NotFoundError } from '../errors';

const PROTECTED_KEYS: readonly string[] = ['id', 'createdAt', 'updatedAt'];

/**
 * Prepares a domain patch for Drizzle `.set()`: drops `undefined` values (so only
 * provided fields change) and, defensively, keys a patch must never overwrite.
 */
export function cleanPatch<T extends object>(patch: T): Partial<T> {
  const out: Partial<T> = {};
  for (const key of Object.keys(patch) as (keyof T & string)[]) {
    if (patch[key] !== undefined && !PROTECTED_KEYS.includes(key)) out[key] = patch[key];
  }
  return out;
}

/** Throws NotFoundError for a missing row. */
export function required<T>(value: T | null | undefined, entity: string, id: string): T {
  if (value === null || value === undefined) throw new NotFoundError(entity, id);
  return value;
}

/** SQLite bound-parameter limit is 999 on old builds; keep multi-row inserts below it. */
export function chunk<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
