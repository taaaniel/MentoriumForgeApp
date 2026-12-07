/**
 * Small shared helpers for domain services: errors, clock, text normalisation.
 * Pure TypeScript — no React Native or storage imports.
 */

export type DomainErrorCode = 'not_found' | 'invalid_state' | 'validation' | 'analysis_failed';

export class DomainError extends Error {
  readonly code: DomainErrorCode;

  constructor(code: DomainErrorCode, message: string) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
  }
}

/** Injectable clock (tests pass a deterministic one). */
export type Clock = () => Date;

export const systemClock: Clock = () => new Date();

/** Local calendar day 'YYYY-MM-DD' for activity logs. */
export function toLocalDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Normalises text for duplicate detection: lower case, no diacritics,
 * no punctuation, single spaces. "Ja  poszedłem!" → "ja poszedlem".
 */
export function normalizeText(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l')
    .replace(/Ł/g, 'L')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** Message of an unknown thrown value, never exposing objects. */
export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return 'Nieznany błąd';
}

export function isAbortError(error: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) return true;
  if (error instanceof Error) {
    if (error.name === 'AbortError') return true;
    if (error.name === 'AiError' && 'code' in error && error.code === 'cancelled') return true;
  }
  return false;
}
