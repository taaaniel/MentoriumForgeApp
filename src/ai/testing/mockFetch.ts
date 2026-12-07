import type { AiProviderConfig, AiProviderKind } from '../../domain/types';
import { AiError, type FetchFn } from '../types';

/** Test-only helpers. No network: every call is answered from a queue of scripted replies. */

export interface RecordedCall {
  readonly url: string;
  readonly method: string;
  readonly headers: Record<string, string>;
  readonly body: unknown;
}

export type ScriptedReply =
  | { readonly status: number; readonly json?: unknown; readonly text?: string }
  | { readonly networkError: true }
  /** Never resolves until the request signal aborts. */
  | { readonly hang: true };

function headersToRecord(headers: HeadersInit | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!headers) return out;
  if (Array.isArray(headers)) {
    for (const [k, v] of headers) out[k] = v;
  } else if (typeof Headers !== 'undefined' && headers instanceof Headers) {
    headers.forEach((v, k) => {
      out[k] = v;
    });
  } else {
    Object.assign(out, headers);
  }
  return out;
}

function makeResponse(status: number, bodyText: string): Response {
  return new Response(bodyText, { status, headers: { 'Content-Type': 'application/json' } });
}

export interface MockFetch {
  readonly fetch: FetchFn;
  readonly calls: RecordedCall[];
}

export function mockFetch(replies: ScriptedReply[]): MockFetch {
  const calls: RecordedCall[] = [];
  const queue = [...replies];
  const fetch: FetchFn = (url, init) => {
    const bodyText = typeof init?.body === 'string' ? init.body : undefined;
    calls.push({
      url,
      method: init?.method ?? 'GET',
      headers: headersToRecord(init?.headers),
      body: bodyText === undefined ? undefined : JSON.parse(bodyText),
    });
    const reply = queue.shift();
    if (!reply) return Promise.reject(new Error(`Unexpected fetch: ${url}`));
    const signal = init?.signal;
    if ('hang' in reply) {
      return new Promise<Response>((_resolve, reject) => {
        const fail = (): void => reject(new Error('aborted'));
        if (signal?.aborted) fail();
        signal?.addEventListener('abort', fail);
      });
    }
    if ('networkError' in reply) return Promise.reject(new TypeError('Network request failed'));
    const text = reply.text ?? (reply.json === undefined ? '' : JSON.stringify(reply.json));
    return Promise.resolve(makeResponse(reply.status, text));
  };
  return { fetch, calls };
}

export function providerConfig(kind: AiProviderKind, overrides: Partial<AiProviderConfig> = {}): AiProviderConfig {
  return {
    id: 'provider-1',
    kind,
    name: 'Test',
    baseUrl: 'https://example.test/v1',
    defaultModel: 'test-model',
    params: {},
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

/** Obviously fake key used in all fixtures. */
export const FAKE_KEY = 'sk-test-FAKE0000000000';

/** Awaits `promise` expecting an AiError rejection; fails the test otherwise. */
export async function captureAiError(promise: Promise<unknown>): Promise<AiError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof AiError) return error;
    throw new Error(`Expected AiError, got ${String(error)}`);
  }
  throw new Error('Expected promise to reject');
}
