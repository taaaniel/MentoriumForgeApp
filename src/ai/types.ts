import type { AiProviderConfig, AiProviderKind } from '../domain/types';

/**
 * Provider-independent LLM port. Adapters live in src/ai/providers/.
 * Not every model supports streaming, JSON mode, tools or audio — check
 * `capabilities` before relying on them.
 */

export type ChatRole = 'system' | 'user' | 'assistant';

export interface ChatMessage {
  readonly role: ChatRole;
  readonly content: string;
}

export interface ChatRequest {
  readonly model: string;
  readonly messages: readonly ChatMessage[];
  readonly temperature?: number;
  readonly maxTokens?: number;
  readonly topP?: number;
  /** 'json' asks for a JSON object when the provider supports it; callers must still validate. */
  readonly responseFormat?: 'text' | 'json';
  /** Abort to cancel an in-flight answer. */
  readonly signal?: AbortSignal;
}

export interface ChatUsage {
  readonly inputTokens?: number;
  readonly outputTokens?: number;
}

export interface ChatResponse {
  readonly content: string;
  readonly model: string;
  readonly usage?: ChatUsage;
}

export interface ProviderCapabilities {
  readonly jsonMode: boolean;
  readonly listModels: boolean;
  readonly streaming: boolean;
}

export interface ConnectionTestResult {
  readonly ok: boolean;
  readonly latencyMs: number;
  readonly models?: readonly string[];
  /** Human readable (Polish) error, never contains the API key. */
  readonly error?: string;
}

export interface LlmProvider {
  readonly kind: AiProviderKind;
  readonly capabilities: ProviderCapabilities;
  chat(request: ChatRequest): Promise<ChatResponse>;
  listModels(): Promise<string[]>;
  testConnection(): Promise<ConnectionTestResult>;
}

export type AiErrorCode =
  | 'network'
  | 'timeout'
  | 'unauthorized'
  | 'rate_limited'
  | 'bad_request'
  | 'server'
  | 'cancelled'
  | 'invalid_response'
  | 'not_configured';

export class AiError extends Error {
  readonly code: AiErrorCode;
  readonly status?: number;

  constructor(code: AiErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'AiError';
    this.code = code;
    this.status = status;
  }

  /** Errors worth an automatic retry. */
  get retryable(): boolean {
    return this.code === 'network' || this.code === 'timeout' || this.code === 'rate_limited' || this.code === 'server';
  }
}

/** Secrets port — implemented with expo-secure-store; never persisted in SQLite or backups. */
export interface KeyVault {
  getApiKey(providerId: string): Promise<string | null>;
  setApiKey(providerId: string, apiKey: string): Promise<void>;
  deleteApiKey(providerId: string): Promise<void>;
}

export type FetchFn = (input: string, init?: RequestInit) => Promise<Response>;

export interface ProviderFactoryDeps {
  readonly fetch: FetchFn;
  readonly keyVault: KeyVault;
  /** Request timeout in ms (default 60 000). */
  readonly timeoutMs?: number;
  /** Optional OpenRouter attribution (`HTTP-Referer` / `X-Title` headers). Ignored by other kinds. */
  readonly appInfo?: { readonly referer?: string; readonly title?: string };
  /** Clock for `testConnection` latency (defaults to Date.now); injectable for tests. */
  readonly now?: () => number;
}

export type ProviderFactory = (config: AiProviderConfig, deps: ProviderFactoryDeps) => Promise<LlmProvider>;
