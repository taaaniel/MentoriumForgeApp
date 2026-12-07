import type { AiProviderKind, ModelParameters } from '../../domain/types';
import { notConfiguredError, toAiError } from '../errors';
import type { HttpClient } from '../http';
import { AiError, type ChatRequest, type ConnectionTestResult } from '../types';

/** Everything an adapter needs; assembled by `createProvider`. */
export interface AdapterOptions {
  readonly kind: AiProviderKind;
  /** Normalised (no trailing slash). */
  readonly baseUrl: string;
  readonly apiKey: string | null;
  readonly http: HttpClient;
  readonly defaultModel: string;
  readonly params: ModelParameters;
  /** Set when the provider cannot be used yet (missing key, placeholder URL…). */
  readonly configError: AiError | null;
  /** Optional OpenRouter attribution headers. */
  readonly appInfo?: { readonly referer?: string; readonly title?: string };
  /** Clock for latency measurement (tests). */
  readonly now?: () => number;
}

export interface ResolvedChatParams {
  readonly model: string;
  readonly temperature?: number;
  readonly maxTokens?: number;
  readonly topP?: number;
}

export function assertConfigured(options: AdapterOptions): void {
  if (options.configError) throw options.configError;
}

/** Merges request values over provider defaults; resolves the model. */
export function resolveChatParams(options: AdapterOptions, request: ChatRequest): ResolvedChatParams {
  const model = request.model.trim() || options.defaultModel.trim();
  if (!model) throw notConfiguredError('Nie wybrano modelu. Wpisz nazwę modelu w ustawieniach dostawcy.');
  return {
    model,
    temperature: request.temperature ?? options.params.temperature,
    maxTokens: request.maxTokens ?? options.params.maxTokens,
    topP: request.topP ?? options.params.topP,
  };
}

/** Uniform connection test: list models (cheap, no tokens). Optional fallback probe when listing is unsupported. */
export async function runConnectionTest(
  options: AdapterOptions,
  listModels: () => Promise<string[]>,
  fallbackProbe?: () => Promise<void>,
): Promise<ConnectionTestResult> {
  const now = options.now ?? Date.now;
  const started = now();
  const secrets = options.apiKey ? [options.apiKey] : [];
  try {
    const models = await listModels();
    return { ok: true, latencyMs: now() - started, models };
  } catch (error) {
    const aiError = toAiError(error, secrets);
    if (fallbackProbe && aiError.code === 'bad_request' && aiError.status === 404) {
      try {
        await fallbackProbe();
        return { ok: true, latencyMs: now() - started };
      } catch (probeError) {
        return { ok: false, latencyMs: now() - started, error: toAiError(probeError, secrets).message };
      }
    }
    return { ok: false, latencyMs: now() - started, error: aiError.message };
  }
}

export function uniqueSorted(values: readonly string[]): string[] {
  return Array.from(new Set(values.filter((v) => v.length > 0))).sort((a, b) => a.localeCompare(b));
}

export function isAiError(error: unknown): error is AiError {
  return error instanceof AiError;
}
