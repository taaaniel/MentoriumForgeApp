import { cancelledError } from './errors';
import { AiError } from './types';

export type SleepFn = (ms: number, signal?: AbortSignal) => Promise<void>;

export interface RetryOptions {
  /** Additional attempts after the first one (default 2 → up to 3 calls). */
  readonly retries?: number;
  /** Delay before retry n (0-based) is `baseDelayMs * 2^n`, capped by `maxDelayMs`. Default 500. */
  readonly baseDelayMs?: number;
  readonly maxDelayMs?: number;
  /** Injectable for tests; must reject (or resolve early) when `signal` aborts. */
  readonly sleep?: SleepFn;
  readonly signal?: AbortSignal;
  readonly onRetry?: (error: AiError, attempt: number, delayMs: number) => void;
}

/** setTimeout-based sleep that rejects with AiError 'cancelled' on abort. */
export const defaultSleep: SleepFn = (ms, signal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(cancelledError());
      return;
    }
    const onAbort = (): void => {
      clearTimeout(timer);
      reject(cancelledError());
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });

/**
 * Retries `fn` only for retryable {@link AiError}s (network, timeout, rate_limited, server).
 * Anything else — including 'cancelled' — is rethrown immediately. Honours `signal`.
 */
export async function withRetry<T>(fn: (attempt: number) => Promise<T>, options: RetryOptions = {}): Promise<T> {
  const retries = Math.max(0, options.retries ?? 2);
  const baseDelayMs = options.baseDelayMs ?? 500;
  const maxDelayMs = options.maxDelayMs ?? 8_000;
  const sleep = options.sleep ?? defaultSleep;
  const { signal } = options;

  for (let attempt = 0; ; attempt += 1) {
    if (signal?.aborted) throw cancelledError();
    try {
      return await fn(attempt);
    } catch (error) {
      if (!(error instanceof AiError) || !error.retryable || attempt >= retries) throw error;
      if (signal?.aborted) throw cancelledError();
      const delayMs = Math.min(maxDelayMs, baseDelayMs * 2 ** attempt);
      options.onRetry?.(error, attempt + 1, delayMs);
      await sleep(delayMs, signal);
      if (signal?.aborted) throw cancelledError();
    }
  }
}
