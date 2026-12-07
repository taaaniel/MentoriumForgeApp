import { z } from 'zod';

import { invalidResponseError } from '../errors';
import type { HttpHeaders } from '../http';
import { PROVIDER_DEFAULTS } from '../providerDefaults';
import type { ChatRequest, ChatResponse, LlmProvider } from '../types';
import { type AdapterOptions, assertConfigured, isAiError, resolveChatParams, runConnectionTest, uniqueSorted } from './shared';

/**
 * Anthropic Messages API adapter (raw REST, no SDK — keeps the bundle small and lets
 * tests inject `fetch`).
 *
 * POST {baseUrl}/v1/messages, GET {baseUrl}/v1/models; headers `x-api-key` and
 * `anthropic-version: 2023-06-01`. System messages are hoisted into `system`.
 *
 * Native apps do NOT send `anthropic-dangerous-direct-browser-access`: that header only
 * opts browsers into CORS. React Native's fetch is not subject to CORS. If a web build is
 * ever added, it would need that header (and a different key-handling story).
 *
 * Newer Claude models reject `temperature` / `top_p` with HTTP 400. When that happens the
 * request is retried once without sampling parameters.
 */

export const ANTHROPIC_VERSION = '2023-06-01';
/** `max_tokens` is mandatory on the Messages API. */
export const ANTHROPIC_DEFAULT_MAX_TOKENS = 4096;

const messageResponseSchema = z.object({
  model: z.string().optional(),
  content: z.array(z.object({ type: z.string(), text: z.string().optional() })),
  stop_reason: z.string().nullable().optional(),
  usage: z
    .object({
      input_tokens: z.number().optional(),
      output_tokens: z.number().optional(),
    })
    .optional(),
});

const modelListSchema = z.object({
  data: z.array(z.object({ id: z.string() })),
});

/** Accepts both `https://api.anthropic.com` and `https://api.anthropic.com/v1`. */
function apiRoot(baseUrl: string): string {
  return baseUrl.replace(/\/v1$/, '');
}

export function createAnthropicProvider(options: AdapterOptions): LlmProvider {
  const root = apiRoot(options.baseUrl);
  const headers: HttpHeaders = {
    ...(options.apiKey ? { 'x-api-key': options.apiKey } : {}),
    'anthropic-version': ANTHROPIC_VERSION,
  };

  async function listModels(): Promise<string[]> {
    assertConfigured(options);
    const raw = await options.http.getJson(`${root}/v1/models?limit=1000`, headers);
    const parsed = modelListSchema.safeParse(raw);
    if (!parsed.success) throw invalidResponseError('lista modeli ma nieoczekiwany format.');
    return uniqueSorted(parsed.data.data.map((m) => m.id));
  }

  async function chat(request: ChatRequest): Promise<ChatResponse> {
    assertConfigured(options);
    const params = resolveChatParams(options, request);
    const system = request.messages
      .filter((m) => m.role === 'system')
      .map((m) => m.content)
      .join('\n\n');
    const messages = request.messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({ role: m.role, content: m.content }));

    const body: Record<string, unknown> = {
      model: params.model,
      max_tokens: params.maxTokens ?? ANTHROPIC_DEFAULT_MAX_TOKENS,
      messages,
    };
    if (system.length > 0) body.system = system;
    const sampling: Record<string, number> = {};
    if (params.temperature !== undefined) sampling.temperature = params.temperature;
    if (params.topP !== undefined) sampling.top_p = params.topP;
    const hasSampling = Object.keys(sampling).length > 0;

    const url = `${root}/v1/messages`;
    let raw: unknown;
    try {
      raw = await options.http.postJson(url, headers, { ...body, ...sampling }, request.signal);
    } catch (error) {
      const rejectedSampling =
        hasSampling && isAiError(error) && error.status === 400 && /temperature|top_p|sampling/i.test(error.message);
      if (!rejectedSampling) throw error;
      raw = await options.http.postJson(url, headers, body, request.signal);
    }

    const parsed = messageResponseSchema.safeParse(raw);
    if (!parsed.success) throw invalidResponseError('brak pola content.');
    if (parsed.data.stop_reason === 'refusal') {
      throw invalidResponseError('model odmówił odpowiedzi na to zapytanie.');
    }
    const content = parsed.data.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text ?? '')
      .join('');
    if (content.trim().length === 0) {
      throw invalidResponseError(
        parsed.data.stop_reason === 'max_tokens' ? 'model wyczerpał limit tokenów przed udzieleniem odpowiedzi.' : 'model zwrócił pustą odpowiedź.',
      );
    }
    const usage = parsed.data.usage;
    return {
      content,
      model: parsed.data.model ?? params.model,
      usage: usage ? { inputTokens: usage.input_tokens, outputTokens: usage.output_tokens } : undefined,
    };
  }

  return {
    kind: 'anthropic',
    capabilities: PROVIDER_DEFAULTS.anthropic.capabilities,
    chat,
    listModels,
    testConnection: () => runConnectionTest(options, listModels),
  };
}
