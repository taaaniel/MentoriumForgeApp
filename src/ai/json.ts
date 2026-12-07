import type { z } from 'zod';

/**
 * Helpers for turning model text into validated data. Models wrap JSON in code fences,
 * add prose before/after it, or emit several candidates — these helpers find the first
 * syntactically valid JSON value and validate it with zod.
 */

function tryParse(text: string): { ok: true; value: unknown } | { ok: false } {
  try {
    const value: unknown = JSON.parse(text);
    return { ok: true, value };
  } catch {
    return { ok: false };
  }
}

/** Returns the end index (inclusive) of the balanced `{…}` / `[…]` starting at `start`, or -1. */
function findBalancedEnd(text: string, start: number): number {
  const stack: string[] = [];
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') stack.push('}');
    else if (ch === '[') stack.push(']');
    else if (ch === '}' || ch === ']') {
      if (stack.pop() !== ch) return -1;
      if (stack.length === 0) return i;
    }
  }
  return -1;
}

function scanForJson(text: string, openers: readonly string[]): unknown {
  for (let i = 0; i < text.length; i += 1) {
    if (!openers.includes(text[i])) continue;
    const end = findBalancedEnd(text, i);
    if (end === -1) continue;
    const parsed = tryParse(text.slice(i, end + 1));
    if (parsed.ok) return parsed.value;
  }
  return undefined;
}

const FENCE_PATTERN = /```[a-zA-Z0-9_-]*[ \t]*\r?\n?([\s\S]*?)```/g;

/**
 * Finds the first JSON object or array in `text`: whole text → fenced blocks → balanced scan.
 * Returns `undefined` when nothing parses.
 */
export function extractJsonValue(text: string, openers: readonly string[] = ['{', '[']): unknown {
  const cleaned = text.replace(/^﻿/, '').trim();
  const whole = tryParse(cleaned);
  if (whole.ok && typeof whole.value === 'object' && whole.value !== null) {
    const isArray = Array.isArray(whole.value);
    if ((isArray && openers.includes('[')) || (!isArray && openers.includes('{'))) return whole.value;
  }
  for (const match of cleaned.matchAll(FENCE_PATTERN)) {
    const found = scanForJson(match[1], openers);
    if (found !== undefined) return found;
  }
  return scanForJson(cleaned, openers);
}

/** Extracts the first JSON *object* (not array) from model output, or `null`. */
export function extractJsonObject(text: string): Record<string, unknown> | null {
  const value = extractJsonValue(text, ['{']);
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return Object.fromEntries(Object.entries(value));
  }
  return null;
}

export interface JsonParseIssue {
  /** Dot path, e.g. `mistakes.0.correction` ('' = root). */
  readonly path: string;
  readonly message: string;
}

export type ParseWithSchemaResult<T> =
  | { readonly ok: true; readonly data: T }
  | {
      readonly ok: false;
      readonly error: {
        readonly kind: 'no_json' | 'schema';
        /** Polish, safe to show in UI. */
        readonly message: string;
        readonly issues: readonly JsonParseIssue[];
      };
    };

/** Extracts JSON from model text and validates it with a zod (v4) schema. Never throws. */
export function parseWithSchema<S extends z.ZodType>(text: string, schema: S): ParseWithSchemaResult<z.output<S>> {
  const value = extractJsonValue(text);
  if (value === undefined) {
    return {
      ok: false,
      error: { kind: 'no_json', message: 'Odpowiedź modelu nie zawiera poprawnego JSON-a.', issues: [] },
    };
  }
  const result = schema.safeParse(value);
  if (result.success) return { ok: true, data: result.data };
  return {
    ok: false,
    error: {
      kind: 'schema',
      message: 'Odpowiedź modelu ma nieprawidłową strukturę.',
      issues: result.error.issues.map((issue) => ({
        path: issue.path.map((segment) => String(segment)).join('.'),
        message: issue.message,
      })),
    },
  };
}
