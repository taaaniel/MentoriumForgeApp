import type { ReactNode } from 'react';

import { InMemoryKeyVault, type LlmProvider } from '@/ai';
import { AppServicesProvider, buildAppServices } from '@/app-services';
import { analyzeConversation, createConversationService, type Agent } from '@/domain';
import { createInMemoryRepositories, createScriptedLlmProvider, type InMemoryRepositories, type ScriptedLlmProvider } from '@/domain/testing';
import { ThemeProvider } from '@/design-system';

export type TestServices = ReturnType<typeof buildAppServices>;

/**
 * App services over in-memory repositories with a fixed (scripted) LLM.
 * `buildAppServices` has no resolver override, so the services that call the
 * LLM are rebuilt here with the fixed resolver.
 */
export function createTestServices(provider: LlmProvider = createScriptedLlmProvider(), repos = createInMemoryRepositories()) {
  const fetchStub: typeof fetch = () => Promise.reject(new Error('network disabled in tests'));
  const base = buildAppServices(repos, new InMemoryKeyVault(), fetchStub);
  const resolveProvider = async (_agent: Pick<Agent, 'providerId' | 'model'>) => ({
    provider,
    model: 'fake-model',
    params: { temperature: 0.2 },
  });
  const services: TestServices = {
    ...base,
    resolveProvider,
    conversations: createConversationService({ repos, resolveProvider }),
    analyze: (conversationId, options) => analyzeConversation({ repos, resolveProvider }, conversationId, options),
  };
  return { services, repos };
}

export function createTestWrapper(services: TestServices) {
  return function TestWrapper({ children }: { readonly children: ReactNode }) {
    return (
      <ThemeProvider preference="light">
        <AppServicesProvider services={services} loading={null} renderError={() => null}>
          {children}
        </AppServicesProvider>
      </ThemeProvider>
    );
  };
}

export type { InMemoryRepositories, ScriptedLlmProvider };
