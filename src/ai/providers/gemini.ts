import { z } from 'zod';

import { invalidResponseError } from '../errors';
import type { HttpHeaders } from '../http';
import { PROVIDER_DEFAULTS } from '../providerDefaults';
import type { ChatRequest, ChatResponse, LlmProvider } from '../types';
import { type AdapterOptions, assertConfigured, resolveChatParams, runConnectionTest, uniqueSorted } from './shared';

/**
 * Google Gemini (Generative Language API, REST v1beta) adapter.
 *
 * POST {baseUrl}/v1beta/models/{model}:generateContent — key sent in the `x-goog-api-key`
 * header (never in the query string, so it cannot leak through URL logging).
 * Roles: assistant → `model`, system → `systemInstruction`.
 * JSON mode: `generationConfig.responseMimeType = 'application/json'`.
 */

const responseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({ parts: z.array(z.object({ text: z.string().optional() })).optional() }).optional(),
        finishReason: z.string().optional(),
      }),
    )
    .optional(),
  promptFeedback: z.object({ blockReason: z.string().optional() }).optional(),
  usageMetadata: z
    .object({
      promptTokenCount: z.number().optional(),
      candidatesTokenCount: z.number().optional(),
    })
    .optional(),
  modelVersion: z.string().optional(),
});

const modelListSchema = z.object({
  models: z
    .array(
      z.object({
        name: z.string(),
        supportedGenerationMethods: z.array(z.string()).optional(),
      }),
    )
    .optional(),
});

/** `models/gemini-x` → `gemini-x`. */
export function stripModelsPrefix(name: string): string {
  return name.replace(/^models\//, '');
}

/** Accepts `https://generativelanguage.googleapis.com` with or without a trailing `/v1beta`. */
function apiRoot(baseUrl: string): string {
  return baseUrl.replace(/\/v1(beta)?$/, '');
}

export function createGeminiProvider(options: AdapterOptions): LlmProvider {
  const root = apiRoot(options.baseUrl);
  const headers: HttpHeaders = options.apiKey ? { 'x-goog-api-key': options.apiKey } : {};

  async function listModels(): Promise<string[]> {
    assertConfigured(options);
    const raw = await options.http.getJson(`${root}/v1beta/models?pageSize=1000`, headers);
    const parsed = modelListSchema.safeParse(raw);
    if (!parsed.success) throw invalidResponseError('lista modeli ma nieoczekiwany format.');
    return uniqueSorted(
      (parsed.data.models ?? [])
        .filter((m) => !m.supportedGenerationMethods || m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => stripModelsPrefix(m.name)),
    );
  }

  async function chat(request: ChatRequest): Promise<ChatResponse> {
    assertConfigured(options);
    const params = resolveChatParams(options, request);
    const model = stripModelsPrefix(params.model);

    const systemText = request.messages
      .filter((m) => m.role === 'system')
      .map((m) => m.content)
      .join('\n\n');
    const contents = request.messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));

    const generationConfig: Record<string, unknown> = {};
    if (params.temperature !== undefined) generationConfig.temperature = params.temperature;
    if (params.maxTokens !== undefined) generationConfig.maxOutputTokens = params.maxTokens;
    if (params.topP !== undefined) generationConfig.topP = params.topP;
    if (request.responseFormat === 'json') generationConfig.responseMimeType = 'application/json';

    const body: Record<string, unknown> = { contents };
    if (systemText.length > 0) body.systemInstruction = { parts: [{ text: systemText }] };
    if (Object.keys(generationConfig).length > 0) body.generationConfig = generationConfig;

    const raw = await options.http.postJson(
      `${root}/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      headers,
      body,
      request.signal,
    );

    const parsed = responseSchema.safeParse(raw);
    if (!parsed.success) throw invalidResponseError('nieoczekiwany format odpowiedzi Gemini.');
    if (parsed.data.promptFeedback?.blockReason) {
      throw invalidResponseError('zapytanie zostało zablokowane przez filtry bezpieczeństwa dostawcy.');
    }
    const candidate = parsed.data.candidates?.[0];
    const content = (candidate?.content?.parts ?? []).map((p) => p.text ?? '').join('');
    if (content.trim().length === 0) {
      const reason = candidate?.finishReason;
      throw invalidResponseError(
        reason === 'MAX_TOKENS'
          ? 'model wyczerpał limit tokenów przed udzieleniem odpowiedzi.'
          : reason === 'SAFETY'
            ? 'odpowiedź została zablokowana przez filtry bezpieczeństwa dostawcy.'
            : 'model zwrócił pustą odpowiedź.',
      );
    }
    const usage = parsed.data.usageMetadata;
    return {
      content,
      model: parsed.data.modelVersion ?? model,
      usage: usage ? { inputTokens: usage.promptTokenCount, outputTokens: usage.candidatesTokenCount } : undefined,
    };
  }

  return {
    kind: 'gemini',
    capabilities: PROVIDER_DEFAULTS.gemini.capabilities,
    chat,
    listModels,
    testConnection: () => runConnectionTest(options, listModels),
  };
}
