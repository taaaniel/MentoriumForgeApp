import { z } from 'zod';

import { invalidResponseError } from '../errors';
import type { HttpHeaders } from '../http';
import { PROVIDER_DEFAULTS } from '../providerDefaults';
import type { ChatRequest, ChatResponse, LlmProvider } from '../types';
import {
  type AdapterOptions,
  assertConfigured,
  isAiError,
  resolveChatParams,
  runConnectionTest,
  uniqueSorted,
} from './shared';

/**
 * One adapter for every OpenAI Chat Completions–compatible server:
 * `openai`, `openrouter`, `ollama`, `lmstudio`, `openai-compatible`.
 *
 * POST {baseUrl}/chat/completions, GET {baseUrl}/models.
 * JSON mode uses `response_format: { type: 'json_object' }`. For every kind except
 * `openai` it is best-effort: on HTTP 400 the request is retried once without it
 * (LM Studio, many Ollama models and custom servers reject `json_object`).
 */

const contentPartSchema = z.object({ type: z.string(), text: z.string().optional() });

const chatCompletionSchema = z.object({
  model: z.string().optional(),
  choices: z
    .array(
      z.object({
        message: z.object({
          content: z.union([z.string(), z.array(contentPartSchema), z.null()]).optional(),
        }),
        finish_reason: z.string().nullable().optional(),
      }),
    )
    .min(1),
  usage: z
    .object({
      prompt_tokens: z.number().optional(),
      completion_tokens: z.number().optional(),
    })
    .nullable()
    .optional(),
});

const modelListSchema = z.object({
  data: z.array(z.object({ id: z.string() })),
});

export type OpenAiCompatibleKind = 'openai' | 'openrouter' | 'ollama' | 'lmstudio' | 'openai-compatible';

function buildHeaders(options: AdapterOptions): HttpHeaders {
  const headers: Record<string, string> = {};
  if (options.apiKey) headers.Authorization = `Bearer ${options.apiKey}`;
  if (options.kind === 'openrouter') {
    if (options.appInfo?.referer) headers['HTTP-Referer'] = options.appInfo.referer;
    if (options.appInfo?.title) headers['X-Title'] = options.appInfo.title;
  }
  return headers;
}

function contentToText(content: z.infer<typeof chatCompletionSchema>['choices'][number]['message']['content']): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map((part) => part.text ?? '').join('');
  return '';
}

export function createOpenAiCompatibleProvider(options: AdapterOptions): LlmProvider {
  const headers = buildHeaders(options);
  const jsonFallbackAllowed = options.kind !== 'openai';

  async function listModels(): Promise<string[]> {
    assertConfigured(options);
    const raw = await options.http.getJson(`${options.baseUrl}/models`, headers);
    const parsed = modelListSchema.safeParse(raw);
    if (!parsed.success) throw invalidResponseError('lista modeli ma nieoczekiwany format.');
    return uniqueSorted(parsed.data.data.map((m) => m.id));
  }

  async function chat(request: ChatRequest): Promise<ChatResponse> {
    assertConfigured(options);
    const params = resolveChatParams(options, request);
    const body: Record<string, unknown> = {
      model: params.model,
      messages: request.messages.map((m) => ({ role: m.role, content: m.content })),
      stream: false,
    };
    if (params.temperature !== undefined) body.temperature = params.temperature;
    if (params.maxTokens !== undefined) body.max_tokens = params.maxTokens;
    if (params.topP !== undefined) body.top_p = params.topP;

    const wantsJson = request.responseFormat === 'json';
    const url = `${options.baseUrl}/chat/completions`;

    let raw: unknown;
    if (wantsJson) {
      try {
        raw = await options.http.postJson(url, headers, { ...body, response_format: { type: 'json_object' } }, request.signal);
      } catch (error) {
        if (!(jsonFallbackAllowed && isAiError(error) && error.status === 400)) throw error;
        // Best-effort JSON mode: server rejected `response_format`; callers validate the text anyway.
        raw = await options.http.postJson(url, headers, body, request.signal);
      }
    } else {
      raw = await options.http.postJson(url, headers, body, request.signal);
    }

    const parsed = chatCompletionSchema.safeParse(raw);
    if (!parsed.success) throw invalidResponseError('brak pola choices[0].message.');
    const choice = parsed.data.choices[0];
    const content = contentToText(choice.message.content);
    if (content.trim().length === 0) {
      throw invalidResponseError(
        choice.finish_reason === 'length' ? 'model wyczerpał limit tokenów przed udzieleniem odpowiedzi.' : 'model zwrócił pustą odpowiedź.',
      );
    }
    const usage = parsed.data.usage;
    return {
      content,
      model: parsed.data.model ?? params.model,
      usage: usage ? { inputTokens: usage.prompt_tokens, outputTokens: usage.completion_tokens } : undefined,
    };
  }

  return {
    kind: options.kind,
    capabilities: PROVIDER_DEFAULTS[options.kind].capabilities,
    chat,
    listModels,
    testConnection: () =>
      runConnectionTest(options, listModels, async () => {
        // Some custom servers have no /models endpoint — fall back to a 1-token chat;
        // any 2xx JSON answer proves URL, key and model are accepted.
        const { model } = resolveChatParams(options, { model: '', messages: [] });
        await options.http.postJson(`${options.baseUrl}/chat/completions`, headers, {
          model,
          messages: [{ role: 'user', content: 'ping' }],
          max_tokens: 1,
          stream: false,
        });
      }),
  };
}
