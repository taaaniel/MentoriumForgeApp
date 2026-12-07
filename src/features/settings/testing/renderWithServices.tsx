import type { ReactElement, ReactNode } from 'react';
import { Text } from 'react-native';
import { render } from '@testing-library/react-native';

import { InMemoryKeyVault } from '@/ai';
import { AppServicesProvider, buildAppServices, type BackupPort } from '@/app-services';
import { ThemeProvider } from '@/design-system';
import { createInMemoryRepositories, type InMemoryRepositories } from '@/domain/testing';

export interface TestServicesOptions {
  readonly repos?: InMemoryRepositories;
  readonly keyVault?: InMemoryKeyVault;
  readonly fetch?: typeof fetch;
  readonly backup?: BackupPort;
}

const noNetwork: typeof fetch = () => Promise.reject(new Error('Brak sieci w testach.'));

/** In-memory services for feature tests (no SQLite, no SecureStore, no network). */
export function createTestServices(options: TestServicesOptions = {}) {
  const repos = options.repos ?? createInMemoryRepositories();
  const keyVault = options.keyVault ?? new InMemoryKeyVault();
  const built = buildAppServices(repos, keyVault, options.fetch ?? noNetwork);
  const services = options.backup ? { ...built, backup: options.backup } : built;
  return { services, repos, keyVault };
}

export function renderWithServices(ui: ReactElement, services: ReturnType<typeof createTestServices>['services']) {
  function Wrapper({ children }: { readonly children: ReactNode }) {
    return (
      <ThemeProvider preference="light">
        <AppServicesProvider
          services={services}
          loading={<Text>loading</Text>}
          renderError={(message) => <Text>{message}</Text>}
        >
          {children}
        </AppServicesProvider>
      </ThemeProvider>
    );
  }
  return render(ui, { wrapper: Wrapper });
}
