import { defaultSttModel, sttSupport, type SttConfig } from '../ai/stt';
import type { Agent, AiProviderConfig } from '../domain/types';

/**
 * Chooses the STT provider + model for an agent.
 *
 * Interim rule until the domain stores an explicit STT choice (proposed `Agent.sttProviderId` /
 * `Agent.sttModel`, see src/voice/README.md):
 * 1. `override` (e.g. from a future settings screen);
 * 2. the agent's chat provider (or the default provider) when its kind serves `/audio/transcriptions`
 *    and a model is known;
 * 3. the first other configured provider that does (OpenAI → `whisper-1`).
 * So an agent can chat with Anthropic and transcribe with OpenAI. Returns null when nothing fits.
 */
export function selectSttConfig(
  agent: Pick<Agent, 'providerId'>,
  providers: readonly AiProviderConfig[],
  override?: { readonly providerId: string; readonly sttModel: string } | null,
): SttConfig | null {
  if (override) {
    const provider = providers.find((p) => p.id === override.providerId);
    return provider ? { provider, sttModel: override.sttModel } : null;
  }
  const chat = agent.providerId ? providers.find((p) => p.id === agent.providerId) : providers.find((p) => p.isDefault);
  const candidates = [...(chat ? [chat] : []), ...providers.filter((p) => p !== chat)];
  for (const provider of candidates) {
    const model = defaultSttModel(provider.kind);
    if (sttSupport(provider.kind) !== 'none' && model) return { provider, sttModel: model };
  }
  return null;
}
