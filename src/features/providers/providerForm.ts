import { z } from 'zod';

import { AI_PROVIDER_KINDS, getProviderDefaults, normalizeBaseUrl, validateBaseUrl } from '@/ai';
import type { AiProviderConfig, AiProviderKind, ModelParameters, NewEntity } from '@/domain';

import { providerStrings } from './strings';

const e = providerStrings.errors;

const kinds = [
  'openai',
  'anthropic',
  'gemini',
  'openrouter',
  'ollama',
  'lmstudio',
  'openai-compatible',
] as const satisfies readonly AiProviderKind[];

function parseDecimal(value: string): number {
  return Number(value.trim().replace(',', '.'));
}

/** Provider form (all inputs as strings, converted by `toProviderInput`). zod v4, no transforms. */
export const providerFormSchema = z.object({
  kind: z.enum(kinds),
  name: z
    .string()
    .refine((v) => v.trim().length > 0, e.nameRequired)
    .refine((v) => v.trim().length <= 60, e.nameTooLong),
  baseUrl: z.string().superRefine((value, ctx) => {
    const error = validateBaseUrl(value);
    if (error) ctx.addIssue({ code: 'custom', message: error });
  }),
  defaultModel: z.string(),
  temperature: z.string().refine((v) => {
    if (v.trim() === '') return true;
    const n = parseDecimal(v);
    return Number.isFinite(n) && n >= 0 && n <= 2;
  }, e.temperature),
  maxTokens: z.string().refine((v) => {
    if (v.trim() === '') return true;
    return /^\d+$/.test(v.trim()) && Number(v) >= 1 && Number(v) <= 1_000_000;
  }, e.maxTokens),
  /** New key typed by the user; empty keeps the stored one. Never pre-filled. */
  apiKey: z.string(),
});

export type ProviderFormValues = z.infer<typeof providerFormSchema>;

// Keep the literal list in sync with the domain union.
const kindsCheck: readonly AiProviderKind[] = AI_PROVIDER_KINDS;
void kindsCheck;

export function defaultProviderFormValues(kind: AiProviderKind = 'openai'): ProviderFormValues {
  const defaults = getProviderDefaults(kind);
  return {
    kind,
    name: defaults.label,
    baseUrl: defaults.defaultBaseUrl,
    defaultModel: defaults.suggestedModels[0] ?? '',
    temperature: '',
    maxTokens: '',
    apiKey: '',
  };
}

export function providerFormValuesFromConfig(config: AiProviderConfig): ProviderFormValues {
  return {
    kind: config.kind,
    name: config.name,
    baseUrl: config.baseUrl,
    defaultModel: config.defaultModel,
    temperature: config.params.temperature !== undefined ? String(config.params.temperature) : '',
    maxTokens: config.params.maxTokens !== undefined ? String(config.params.maxTokens) : '',
    apiKey: '',
  };
}

export function toModelParameters(values: Pick<ProviderFormValues, 'temperature' | 'maxTokens'>): ModelParameters {
  const params: { temperature?: number; maxTokens?: number } = {};
  if (values.temperature.trim() !== '') params.temperature = parseDecimal(values.temperature);
  if (values.maxTokens.trim() !== '') params.maxTokens = Number(values.maxTokens.trim());
  return params;
}

/** Config fields to persist (the API key is NOT part of it — it goes to the KeyVault only). */
export function toProviderInput(
  values: ProviderFormValues,
  isDefault: boolean,
): NewEntity<AiProviderConfig> {
  return {
    kind: values.kind,
    name: values.name.trim(),
    baseUrl: normalizeBaseUrl(values.baseUrl),
    defaultModel: values.defaultModel.trim(),
    params: toModelParameters(values),
    isDefault,
  };
}

/**
 * When the kind changes, replace base URL / name only if the user has not
 * customised them (they still equal the previous kind's defaults or are empty).
 */
export function applyKindChange(
  values: Pick<ProviderFormValues, 'name' | 'baseUrl'>,
  previousKind: AiProviderKind,
  nextKind: AiProviderKind,
): { name: string; baseUrl: string } {
  const prev = getProviderDefaults(previousKind);
  const next = getProviderDefaults(nextKind);
  const name = values.name.trim() === '' || values.name === prev.label ? next.label : values.name;
  const baseUrl =
    values.baseUrl.trim() === '' || normalizeBaseUrl(values.baseUrl) === normalizeBaseUrl(prev.defaultBaseUrl)
      ? next.defaultBaseUrl
      : values.baseUrl;
  return { name, baseUrl };
}
