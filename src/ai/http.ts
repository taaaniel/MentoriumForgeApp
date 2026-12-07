import { cancelledError, errorFromStatus, invalidResponseError, networkError, timeoutError } from './errors';
import type { FetchFn } from './types';

export const DEFAULT_TIMEOUT_MS = 60_000;

export type HttpHeaders = Readonly<Record<string, string>>;

export interface HttpClient {
  getJson(url: string, headers: HttpHeaders, signal?: AbortSignal): Promise<unknown>;
  postJson(url: string, headers: HttpHeaders, body: unknown, signal?: AbortSignal): Promise<unknown>;
}

export interface HttpClientOptions {
  readonly fetch: FetchFn;
  readonly timeoutMs?: number;
  /** Values to redact from any error message (the API key). */
  readonly secrets?: readonly string[];
}

/**
 * Thin JSON-over-HTTP helper shared by all adapters.
 * - Combines the caller's `signal` with a timeout (`AbortSignal.any` is not available on Hermes).
 * - Caller abort → AiError 'cancelled'; timeout → 'timeout'; fetch rejection → 'network'.
 * - Non-2xx → status-mapped AiError; unparsable body → 'invalid_response'.
 */
export function createHttpClient(options: HttpClientOptions): HttpClient {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const secrets = options.secrets ?? [];

  async function request(url: string, init: RequestInit, signal: AbortSignal | undefined): Promise<unknown> {
    if (signal?.aborted) throw cancelledError();

    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    const onCallerAbort = (): void => controller.abort();
    signal?.addEventListener('abort', onCallerAbort);

    let status: number;
    let ok: boolean;
    let text: string;
    try {
      const response = await options.fetch(url, { ...init, signal: controller.signal });
      status = response.status;
      ok = response.ok;
      text = await response.text();
    } catch {
      if (signal?.aborted) throw cancelledError();
      if (timedOut) throw timeoutError(timeoutMs);
      throw networkError();
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onCallerAbort);
    }

    if (!ok) throw errorFromStatus(status, text, secrets);
    if (text.trim().length === 0) throw invalidResponseError('pusta odpowiedź serwera.');
    try {
      const parsed: unknown = JSON.parse(text);
      return parsed;
    } catch {
      throw invalidResponseError('odpowiedź nie jest poprawnym JSON-em.');
    }
  }

  return {
    getJson: (url, headers, signal) => request(url, { method: 'GET', headers: { Accept: 'application/json', ...headers } }, signal),
    postJson: (url, headers, body, signal) =>
      request(
        url,
        {
          method: 'POST',
          headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...headers },
          body: JSON.stringify(body),
        },
        signal,
      ),
  };
}
