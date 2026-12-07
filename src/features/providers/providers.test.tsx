import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { createInMemoryRepositories } from '@/domain/testing';

import { createTestServices, renderWithServices } from '../settings/testing/renderWithServices';
import { applyKindChange, defaultProviderFormValues, providerFormSchema, toProviderInput } from './providerForm';
import { ProviderEditScreen } from './ProviderEditScreen';
import { ProvidersScreen } from './ProvidersScreen';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockPush(...args),
    replace: (...args: unknown[]) => mockReplace(...args),
    back: () => mockBack(),
  },
}));

beforeEach(() => jest.clearAllMocks());

describe('providerForm', () => {
  it('validates base URL with the AI module messages and numeric params', () => {
    const bad = providerFormSchema.safeParse({
      ...defaultProviderFormValues('ollama'),
      temperature: '3',
      maxTokens: 'x',
    });
    expect(bad.success).toBe(false);
    const messages = bad.success ? [] : bad.error.issues.map((i) => i.message);
    expect(messages).toContain('Zastąp fragment w nawiasach <…> adresem IP komputera w sieci Wi-Fi.');
    expect(messages).toContain('Temperatura musi być liczbą od 0 do 2.');
    expect(providerFormSchema.safeParse(defaultProviderFormValues('openai')).success).toBe(true);
  });

  it('converts params and never includes the API key', () => {
    const input = toProviderInput(
      { ...defaultProviderFormValues('openai'), temperature: '0,7', maxTokens: '512', apiKey: 'sk-test' },
      true,
    );
    expect(input.params).toEqual({ temperature: 0.7, maxTokens: 512 });
    expect(JSON.stringify(input)).not.toContain('sk-test');
  });

  it('replaces only non-customised name and base URL on kind change', () => {
    expect(applyKindChange({ name: 'OpenAI', baseUrl: 'https://api.openai.com/v1' }, 'openai', 'ollama')).toEqual({
      name: 'Ollama (lokalnie)',
      baseUrl: 'http://<LAN-IP>:11434/v1',
    });
    expect(applyKindChange({ name: 'Mój', baseUrl: 'https://x.example/v1' }, 'openai', 'ollama')).toEqual({
      name: 'Mój',
      baseUrl: 'https://x.example/v1',
    });
  });
});

describe('ProviderEditScreen', () => {
  it('creates the first provider as default and stores the key only in the vault', async () => {
    const { services, repos, keyVault } = createTestServices();
    await renderWithServices(<ProviderEditScreen providerId={null} />, services);
    await fireEvent.changeText(await screen.findByTestId('provider-api-key'), 'sk-secret-123');
    await fireEvent.changeText(screen.getByTestId('provider-model'), 'gpt-test');
    await fireEvent.press(screen.getByTestId('provider-save'));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/settings/providers/id-1'));
    const saved = await repos.providers.get('id-1');
    expect(saved?.isDefault).toBe(true);
    expect(saved?.defaultModel).toBe('gpt-test');
    expect(await keyVault.getApiKey('id-1')).toBe('sk-secret-123');
    expect(JSON.stringify(repos.tables.providers.get('id-1'))).not.toContain('sk-secret-123');
  });

  it('shows "saved" key state without revealing the key, and can delete it', async () => {
    const repos = createInMemoryRepositories();
    const p = await repos.providers.create({
      kind: 'openai',
      name: 'OpenAI',
      baseUrl: 'https://api.openai.com/v1',
      defaultModel: 'm',
      params: {},
      isDefault: true,
    });
    const { services, keyVault } = createTestServices({ repos });
    await keyVault.setApiKey(p.id, 'sk-hidden-999');
    await renderWithServices(<ProviderEditScreen providerId={p.id} />, services);
    expect(await screen.findByLabelText('Klucz API: zapisany w bezpiecznym magazynie urządzenia.')).toBeOnTheScreen();
    expect(screen.queryByDisplayValue('sk-hidden-999')).not.toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('provider-delete-key'));
    await waitFor(() => expect(screen.getByText('Klucz API usunięty.')).toBeOnTheScreen());
    expect(await keyVault.getApiKey(p.id)).toBeNull();
  });

  it('blocks save with a placeholder LAN URL and shows LAN tips for Ollama', async () => {
    const { services, repos } = createTestServices();
    await renderWithServices(<ProviderEditScreen providerId={null} />, services);
    await fireEvent.press(await screen.findByTestId('provider-kind-ollama'));
    expect(screen.getByTestId('provider-lan-tips')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('provider-save'));
    expect(
      await screen.findByText('Zastąp fragment w nawiasach <…> adresem IP komputera w sieci Wi-Fi.'),
    ).toBeOnTheScreen();
    expect(await repos.providers.list()).toHaveLength(0);
  });

  it('fetches models through the provider adapter with the injected fetch', async () => {
    const { services } = createTestServices();
    const fakeFetch = jest.fn(async () =>
      new Response(JSON.stringify({ data: [{ id: 'llama3' }, { id: 'qwen' }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as unknown as typeof fetch;
    await renderWithServices(<ProviderEditScreen providerId={null} fetch={fakeFetch} />, services);
    await fireEvent.press(await screen.findByTestId('provider-kind-lmstudio'));
    await fireEvent.changeText(screen.getByTestId('provider-base-url'), 'http://192.168.1.10:1234/v1');
    await fireEvent.press(screen.getByTestId('provider-fetch-models'));
    expect(await screen.findByRole('button', { name: 'llama3' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'qwen' }));
    expect(screen.getByTestId('provider-model').props.value).toBe('qwen');
  });

  it('deletes after confirmation', async () => {
    const repos = createInMemoryRepositories();
    const p = await repos.providers.create({
      kind: 'openai',
      name: 'Do usunięcia',
      baseUrl: 'https://api.openai.com/v1',
      defaultModel: 'm',
      params: {},
      isDefault: false,
    });
    const { services } = createTestServices({ repos });
    const alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
      void buttons?.find((b) => b.style === 'destructive')?.onPress?.();
    });
    await renderWithServices(<ProviderEditScreen providerId={p.id} />, services);
    await fireEvent.press(await screen.findByTestId('provider-remove'));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(await repos.providers.get(p.id)).toBeNull();
    alert.mockRestore();
  });
});

describe('ProvidersScreen', () => {
  it('lists providers with the default marked in text', async () => {
    const repos = createInMemoryRepositories();
    await repos.providers.create({
      kind: 'anthropic',
      name: 'Claude',
      baseUrl: 'https://api.anthropic.com',
      defaultModel: 'claude-haiku-5-5',
      params: {},
      isDefault: true,
    });
    const { services } = createTestServices({ repos });
    await renderWithServices(<ProvidersScreen />, services);
    expect(await screen.findByText('DOMYŚLNY · Anthropic (Claude)')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('provider-id-1'));
    expect(mockPush).toHaveBeenCalledWith('/settings/providers/id-1');
  });

  it('shows the empty state', async () => {
    const { services } = createTestServices();
    await renderWithServices(<ProvidersScreen />, services);
    expect(await screen.findByText('Brak dostawcy AI')).toBeOnTheScreen();
  });
});
