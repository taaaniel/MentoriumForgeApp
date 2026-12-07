import type { AiProviderKind } from '../domain/types';
import type { ProviderCapabilities } from './types';

/**
 * Static, editable defaults per provider kind. Everything here is a *suggestion*
 * shown in the provider form — users can change base URL and model freely.
 *
 * Model suggestions are intentionally sparse: model catalogues change often, so the
 * app should prefer `LlmProvider.listModels()` over these lists. Kinds whose current
 * model ids we could not verify have an empty list.
 */
export interface ProviderKindInfo {
  readonly kind: AiProviderKind;
  /** Polish display name. */
  readonly label: string;
  /** Polish one-line description / hint for the form. */
  readonly description: string;
  /** Value pre-filled in the base URL field. May contain a `<…>` placeholder the user must replace. */
  readonly defaultBaseUrl: string;
  /** Example shown as input placeholder. */
  readonly baseUrlPlaceholder: string;
  readonly suggestedModels: readonly string[];
  readonly requiresApiKey: boolean;
  /** Runs on the user's own computer in the local network. */
  readonly isLocal: boolean;
  readonly capabilities: ProviderCapabilities;
}

/** JSON mode is attempted and silently dropped if the server rejects it (HTTP 400). */
const BEST_EFFORT_JSON: ProviderCapabilities = { jsonMode: true, listModels: true, streaming: false };

export const PROVIDER_DEFAULTS: Readonly<Record<AiProviderKind, ProviderKindInfo>> = {
  openai: {
    kind: 'openai',
    label: 'OpenAI',
    description: 'Modele OpenAI przez oficjalne API. Wymaga własnego klucza API.',
    defaultBaseUrl: 'https://api.openai.com/v1',
    baseUrlPlaceholder: 'https://api.openai.com/v1',
    suggestedModels: [],
    requiresApiKey: true,
    isLocal: false,
    capabilities: { jsonMode: true, listModels: true, streaming: false },
  },
  anthropic: {
    kind: 'anthropic',
    label: 'Anthropic (Claude)',
    description: 'Modele Claude przez Messages API. Wymaga własnego klucza API.',
    defaultBaseUrl: 'https://api.anthropic.com',
    baseUrlPlaceholder: 'https://api.anthropic.com',
    suggestedModels: ['claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-opus-5-5'],
    requiresApiKey: true,
    isLocal: false,
    // No generic JSON switch on the Messages API — callers rely on the prompt + extractJsonObject.
    capabilities: { jsonMode: false, listModels: true, streaming: false },
  },
  gemini: {
    kind: 'gemini',
    label: 'Google Gemini',
    description: 'Modele Gemini przez Generative Language API. Wymaga klucza z Google AI Studio.',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com',
    baseUrlPlaceholder: 'https://generativelanguage.googleapis.com',
    suggestedModels: [],
    requiresApiKey: true,
    isLocal: false,
    capabilities: { jsonMode: true, listModels: true, streaming: false },
  },
  openrouter: {
    kind: 'openrouter',
    label: 'OpenRouter',
    description: 'Jeden klucz do wielu modeli różnych dostawców. Obsługa trybu JSON zależy od modelu.',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    baseUrlPlaceholder: 'https://openrouter.ai/api/v1',
    suggestedModels: [],
    requiresApiKey: true,
    isLocal: false,
    capabilities: BEST_EFFORT_JSON,
  },
  ollama: {
    kind: 'ollama',
    label: 'Ollama (lokalnie)',
    description:
      'Model uruchomiony na Twoim komputerze. Wpisz adres IP komputera w sieci Wi-Fi (nie „localhost”) i uruchom Ollama z OLLAMA_HOST=0.0.0.0.',
    defaultBaseUrl: 'http://<LAN-IP>:11434/v1',
    baseUrlPlaceholder: 'http://192.168.1.10:11434/v1',
    suggestedModels: [],
    requiresApiKey: false,
    isLocal: true,
    capabilities: BEST_EFFORT_JSON,
  },
  lmstudio: {
    kind: 'lmstudio',
    label: 'LM Studio (lokalnie)',
    description:
      'Serwer LM Studio na Twoim komputerze. Włącz „Serve on Local Network” i wpisz adres IP komputera w sieci Wi-Fi.',
    defaultBaseUrl: 'http://<LAN-IP>:1234/v1',
    baseUrlPlaceholder: 'http://192.168.1.10:1234/v1',
    suggestedModels: [],
    requiresApiKey: false,
    isLocal: true,
    capabilities: BEST_EFFORT_JSON,
  },
  'openai-compatible': {
    kind: 'openai-compatible',
    label: 'Zgodny z OpenAI',
    description: 'Dowolny serwer zgodny z OpenAI Chat Completions (np. vLLM, LocalAI). Klucz API opcjonalny.',
    defaultBaseUrl: '',
    baseUrlPlaceholder: 'https://twoj-serwer.example/v1',
    suggestedModels: [],
    requiresApiKey: false,
    isLocal: false,
    capabilities: BEST_EFFORT_JSON,
  },
};

export const AI_PROVIDER_KINDS: readonly AiProviderKind[] = [
  'openai',
  'anthropic',
  'gemini',
  'openrouter',
  'ollama',
  'lmstudio',
  'openai-compatible',
];

export function getProviderDefaults(kind: AiProviderKind): ProviderKindInfo {
  return PROVIDER_DEFAULTS[kind];
}

export function requiresApiKey(kind: AiProviderKind): boolean {
  return PROVIDER_DEFAULTS[kind].requiresApiKey;
}

export function providerLabel(kind: AiProviderKind): string {
  return PROVIDER_DEFAULTS[kind].label;
}

/** True when the URL still contains an unfilled `<…>` placeholder such as `<LAN-IP>`. */
export function isPlaceholderBaseUrl(baseUrl: string): boolean {
  return /<[^>]*>/.test(baseUrl);
}

/** Trims whitespace and trailing slashes. */
export function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, '');
}

/** Validates a base URL for the provider form. Returns a blocking Polish error or `null` if OK. */
export function validateBaseUrl(baseUrl: string): string | null {
  const url = normalizeBaseUrl(baseUrl);
  if (url.length === 0) return 'Podaj adres serwera.';
  if (isPlaceholderBaseUrl(url)) return 'Zastąp fragment w nawiasach <…> adresem IP komputera w sieci Wi-Fi.';
  if (!/^https?:\/\/[^\s/]+/i.test(url)) return 'Adres musi zaczynać się od http:// lub https://.';
  return null;
}

/**
 * Non-blocking hint: `localhost` on a physical phone points at the phone itself
 * (it does work in the iOS Simulator; the Android emulator needs 10.0.2.2).
 */
export function baseUrlWarning(kind: AiProviderKind, baseUrl: string): string | null {
  const url = normalizeBaseUrl(baseUrl);
  if (PROVIDER_DEFAULTS[kind].isLocal && /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(url)) {
    return '„localhost” na telefonie oznacza sam telefon. Wpisz adres IP komputera w sieci Wi-Fi.';
  }
  return null;
}
