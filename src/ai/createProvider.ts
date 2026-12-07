import type { AiProviderConfig } from '../domain/types';
import { notConfiguredError } from './errors';
import { createHttpClient, DEFAULT_TIMEOUT_MS } from './http';
import { isPlaceholderBaseUrl, normalizeBaseUrl, providerLabel, requiresApiKey } from './providerDefaults';
import { createAnthropicProvider } from './providers/anthropic';
import { createGeminiProvider } from './providers/gemini';
import { createOpenAiCompatibleProvider } from './providers/openaiCompatible';
import type { AdapterOptions } from './providers/shared';
import { AiError, type LlmProvider, type ProviderFactory } from './types';

function configurationError(config: AiProviderConfig, baseUrl: string, apiKey: string | null): AiError | null {
  if (baseUrl.length === 0) {
    return notConfiguredError(`Uzupełnij adres serwera dla dostawcy „${providerLabel(config.kind)}”.`);
  }
  if (isPlaceholderBaseUrl(baseUrl)) {
    return notConfiguredError('Zastąp fragment <…> w adresie serwera adresem IP komputera w sieci Wi-Fi.');
  }
  if (!/^https?:\/\//i.test(baseUrl)) {
    return notConfiguredError('Adres serwera musi zaczynać się od http:// lub https://.');
  }
  if (requiresApiKey(config.kind) && !apiKey) {
    return notConfiguredError(`Brak klucza API dla dostawcy „${providerLabel(config.kind)}”. Dodaj klucz w ustawieniach.`);
  }
  return null;
}

/**
 * Builds an {@link LlmProvider} for a stored config. The API key is read from the
 * {@link KeyVault} once, kept only in memory and redacted from every error message.
 *
 * Does not throw for a misconfigured provider (only if the vault itself fails): calls reject with
 * AiError 'not_configured', and `testConnection()` reports it as `{ ok: false, error }`.
 */
export const createProvider: ProviderFactory = async (config, deps): Promise<LlmProvider> => {
  let apiKey: string | null;
  try {
    apiKey = (await deps.keyVault.getApiKey(config.id))?.trim() || null;
  } catch {
    throw notConfiguredError('Nie udało się odczytać klucza API z bezpiecznego magazynu urządzenia.');
  }
  const baseUrl = normalizeBaseUrl(config.baseUrl);
  const options: AdapterOptions = {
    kind: config.kind,
    baseUrl,
    apiKey,
    http: createHttpClient({
      fetch: deps.fetch,
      timeoutMs: deps.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      secrets: apiKey ? [apiKey] : [],
    }),
    defaultModel: config.defaultModel,
    params: config.params,
    configError: configurationError(config, baseUrl, apiKey),
    appInfo: deps.appInfo,
    now: deps.now,
  };

  switch (config.kind) {
    case 'anthropic':
      return createAnthropicProvider(options);
    case 'gemini':
      return createGeminiProvider(options);
    case 'openai':
    case 'openrouter':
    case 'ollama':
    case 'lmstudio':
    case 'openai-compatible':
      return createOpenAiCompatibleProvider(options);
    default: {
      const unknownKind: never = config.kind;
      throw notConfiguredError(`Nieobsługiwany rodzaj dostawcy: ${String(unknownKind)}.`);
    }
  }
};
