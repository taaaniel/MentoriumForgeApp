import * as SecureStore from 'expo-secure-store';

import { InMemoryKeyVault, SecureStoreKeyVault, apiKeyStorageKey } from './keyVault';

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 5,
    getItemAsync: jest.fn((key: string) => Promise.resolve(store.get(key) ?? null)),
    setItemAsync: jest.fn((key: string, value: string) => {
      store.set(key, value);
      return Promise.resolve();
    }),
    deleteItemAsync: jest.fn((key: string) => {
      store.delete(key);
      return Promise.resolve();
    }),
  };
});

const mocked = jest.mocked(SecureStore);

describe('apiKeyStorageKey', () => {
  it('prefixes and sanitises to the SecureStore charset', () => {
    expect(apiKeyStorageKey('3f2b-11aa_x.y')).toBe('mf.apikey.3f2b-11aa_x.y');
    expect(apiKeyStorageKey('a b/c:ł')).toBe('mf.apikey.a_b_c__');
    expect(apiKeyStorageKey('a b/c:ł')).toMatch(/^[\w.-]+$/);
  });

  it('rejects empty ids', () => {
    expect(() => apiKeyStorageKey('  ')).toThrow();
  });
});

describe('SecureStoreKeyVault', () => {
  beforeEach(() => jest.clearAllMocks());

  it('stores, reads and deletes keys under the sanitised name with device-only accessibility', async () => {
    const vault = new SecureStoreKeyVault();
    await vault.setApiKey('prov 1', '  sk-test-FAKE  ');
    expect(mocked.setItemAsync).toHaveBeenCalledWith('mf.apikey.prov_1', 'sk-test-FAKE', {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    });
    await expect(vault.getApiKey('prov 1')).resolves.toBe('sk-test-FAKE');
    await vault.deleteApiKey('prov 1');
    await expect(vault.getApiKey('prov 1')).resolves.toBeNull();
  });

  it('treats an empty key as delete', async () => {
    const vault = new SecureStoreKeyVault();
    await vault.setApiKey('p2', 'sk-test-FAKE');
    await vault.setApiKey('p2', '   ');
    expect(mocked.deleteItemAsync).toHaveBeenCalledWith('mf.apikey.p2', expect.anything());
    await expect(vault.getApiKey('p2')).resolves.toBeNull();
  });
});

describe('InMemoryKeyVault', () => {
  it('round-trips keys', async () => {
    const vault = new InMemoryKeyVault({ a: 'k1' });
    await expect(vault.getApiKey('a')).resolves.toBe('k1');
    await vault.setApiKey('b', ' k2 ');
    await expect(vault.getApiKey('b')).resolves.toBe('k2');
    await vault.deleteApiKey('a');
    await expect(vault.getApiKey('a')).resolves.toBeNull();
  });
});
