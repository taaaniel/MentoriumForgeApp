import { AiError, createProvider, type KeyVault, type LlmProvider } from '../ai';
import type { ProviderRepository } from '../domain/repositories';
import type { Agent, ModelParameters } from '../domain/types';

export interface ResolvedProvider {
  readonly provider: LlmProvider;
  readonly model: string;
  readonly params: ModelParameters;
}

export interface ProviderResolverDeps {
  readonly providers: ProviderRepository;
  readonly keyVault: KeyVault;
  readonly fetch: typeof fetch;
}

/**
 * Resolves the LLM provider + model for an agent: the agent's own provider/model
 * when set, otherwise the default provider and its default model.
 */
export function createProviderResolver({ providers, keyVault, fetch: fetchFn }: ProviderResolverDeps) {
  return async function resolveProvider(agent: Pick<Agent, 'providerId' | 'model'>): Promise<ResolvedProvider> {
    const config = agent.providerId ? await providers.get(agent.providerId) : await providers.getDefault();
    if (!config) {
      throw new AiError(
        'not_configured',
        'Nie skonfigurowano dostawcy AI. Dodaj go w Ustawieniach → Dostawcy AI.',
      );
    }
    const model = agent.model ?? config.defaultModel;
    if (!model) {
      throw new AiError('not_configured', `Dostawca „${config.name}” nie ma wybranego modelu.`);
    }
    const provider = await createProvider(config, {
      fetch: (input, init) => fetchFn(input, init),
      keyVault,
      appInfo: { title: 'Mentorium Forge' },
    });
    return { provider, model, params: config.params };
  };
}

export type ProviderResolver = ReturnType<typeof createProviderResolver>;
