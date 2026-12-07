import { createProvider, normalizeBaseUrl, PROVIDER_DEFAULTS, validateBaseUrl } from '@/ai';
import type { ConnectionTestResult } from '@/ai';
import type { AppServices } from '@/app-services';
import type { AiProviderConfig, AiProviderKind } from '@/domain';

import { onboardingStrings } from './strings';

export interface ProviderFormValues {
  readonly kind: AiProviderKind;
  readonly baseUrl: string;
  readonly apiKey: string;
  readonly model: string;
}

export interface ProviderFormErrors {
  baseUrl?: string;
  apiKey?: string;
  model?: string;
}

/** Initial form for a kind (defaults from src/ai PROVIDER_DEFAULTS). */
export function defaultProviderForm(kind: AiProviderKind): ProviderFormValues {
  const info = PROVIDER_DEFAULTS[kind];
  return { kind, baseUrl: info.defaultBaseUrl, apiKey: '', model: info.suggestedModels[0] ?? '' };
}

export function formFromConfig(config: AiProviderConfig): ProviderFormValues {
  return { kind: config.kind, baseUrl: config.baseUrl, apiKey: '', model: config.defaultModel };
}

/**
 * Pure validation. `requireModel` is false for "Testuj połączenie" (the test can
 * list models) and true when continuing.
 */
export function validateProviderForm(
  values: ProviderFormValues,
  options: { readonly hasSavedKey: boolean; readonly requireModel: boolean },
): ProviderFormErrors {
  const errors: ProviderFormErrors = {};
  const urlError = validateBaseUrl(values.baseUrl);
  if (urlError) errors.baseUrl = urlError;
  if (PROVIDER_DEFAULTS[values.kind].requiresApiKey && !options.hasSavedKey && values.apiKey.trim().length === 0) {
    errors.apiKey = onboardingStrings.provider.missingKey;
  }
  if (options.requireModel && values.model.trim().length === 0) errors.model = onboardingStrings.provider.missingModel;
  return errors;
}

export function hasErrors(errors: ProviderFormErrors): boolean {
  return Object.values(errors).some((e) => e !== undefined);
}

/** Saves (create or update) the provider as default; the API key goes only to the key vault. */
export async function saveProviderForm(
  services: Pick<AppServices, 'repos' | 'keyVault'>,
  values: ProviderFormValues,
  existing: AiProviderConfig | null,
): Promise<AiProviderConfig> {
  const input = {
    kind: values.kind,
    name: PROVIDER_DEFAULTS[values.kind].label,
    baseUrl: normalizeBaseUrl(values.baseUrl),
    defaultModel: values.model.trim(),
    params: existing?.params ?? {},
    isDefault: true,
  };
  const config = existing
    ? await services.repos.providers.update(existing.id, input)
    : await services.repos.providers.create(input);
  await services.repos.providers.setDefault(config.id);
  const key = values.apiKey.trim();
  if (key.length > 0) await services.keyVault.setApiKey(config.id, key);
  return config;
}

/** Real connection test through the provider adapter (no key in errors — see src/ai). */
export async function testProviderConnection(
  services: Pick<AppServices, 'keyVault'>,
  config: AiProviderConfig,
  fetchFn: typeof fetch = fetch,
): Promise<ConnectionTestResult> {
  const provider = await createProvider(config, {
    fetch: (input, init) => fetchFn(input, init),
    keyVault: services.keyVault,
    appInfo: { title: 'Mentorium Forge' },
  });
  return provider.testConnection();
}
