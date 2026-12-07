import { InMemoryKeyVault } from '@/ai';
import { createInMemoryRepositories } from '@/domain/testing';

import { defaultProviderForm, hasErrors, saveProviderForm, validateProviderForm } from './providerForm';
import { saveProfilePatch } from './useOnboardingNavigation';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => false } }));

describe('provider form', () => {
  it('requires an API key for cloud providers unless one is saved', () => {
    const form = defaultProviderForm('openai');
    expect(validateProviderForm(form, { hasSavedKey: false, requireModel: false }).apiKey).toBeDefined();
    expect(validateProviderForm(form, { hasSavedKey: true, requireModel: false }).apiKey).toBeUndefined();
  });
  it('rejects the <LAN-IP> placeholder for local providers and needs a model to continue', () => {
    const errors = validateProviderForm(defaultProviderForm('ollama'), { hasSavedKey: false, requireModel: true });
    expect(errors.baseUrl).toBeDefined();
    expect(errors.apiKey).toBeUndefined();
    expect(errors.model).toBeDefined();
    expect(hasErrors(errors)).toBe(true);
  });
  it('saves the config as default and the key only in the vault', async () => {
    const repos = createInMemoryRepositories();
    const keyVault = new InMemoryKeyVault();
    const config = await saveProviderForm(
      { repos, keyVault },
      { kind: 'openai', baseUrl: 'https://api.openai.com/v1/', apiKey: ' sk-test ', model: 'gpt-x' },
      null,
    );
    expect(config.baseUrl).toBe('https://api.openai.com/v1');
    expect((await repos.providers.getDefault())?.id).toBe(config.id);
    expect(await keyVault.getApiKey(config.id)).toBe('sk-test');
    expect(JSON.stringify(config)).not.toContain('sk-test');
    // Update keeps the stored key when the field is left empty.
    await saveProviderForm({ repos, keyVault }, { kind: 'openai', baseUrl: 'https://api.openai.com/v1', apiKey: '', model: 'gpt-y' }, config);
    expect(await keyVault.getApiKey(config.id)).toBe('sk-test');
    expect((await repos.providers.list()).length).toBe(1);
  });
});

describe('saveProfilePatch', () => {
  it('creates the profile on first save, then patches it', async () => {
    const repos = createInMemoryRepositories();
    const created = await saveProfilePatch({ repos }, { displayName: 'Ola' });
    expect(created).toMatchObject({ displayName: 'Ola', themePreference: 'system', onboardingCompletedAt: null });
    const updated = await saveProfilePatch({ repos }, { learningGoals: ['.NET'] });
    expect(updated).toMatchObject({ displayName: 'Ola', learningGoals: ['.NET'] });
  });
});
