import * as SecureStore from 'expo-secure-store';

import type { KeyVault } from './types';

/** SecureStore keys may only contain alphanumerics, `.`, `-` and `_`. */
const KEY_PREFIX = 'mf.apikey.';

/** Maps a provider id to a SecureStore-safe key: `mf.apikey.<sanitized id>`. */
export function apiKeyStorageKey(providerId: string): string {
  const trimmed = providerId.trim();
  if (trimmed.length === 0) throw new Error('providerId must not be empty');
  return `${KEY_PREFIX}${trimmed.replace(/[^A-Za-z0-9._-]/g, '_')}`;
}

/** Minimal slice of expo-secure-store used by the vault (injectable for tests). */
export interface SecureStoreLike {
  getItemAsync(key: string, options?: SecureStore.SecureStoreOptions): Promise<string | null>;
  setItemAsync(key: string, value: string, options?: SecureStore.SecureStoreOptions): Promise<void>;
  deleteItemAsync(key: string, options?: SecureStore.SecureStoreOptions): Promise<void>;
}

/**
 * Keychain (iOS) / Keystore-backed (Android) storage for BYOK API keys.
 * `AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`: readable in background after first unlock,
 * never migrated to another device via backup/restore.
 *
 * Never log the values returned by this class.
 */
export class SecureStoreKeyVault implements KeyVault {
  private readonly store: SecureStoreLike;
  private readonly storeOptions: SecureStore.SecureStoreOptions;

  constructor(store: SecureStoreLike = SecureStore) {
    this.store = store;
    this.storeOptions = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };
  }

  async getApiKey(providerId: string): Promise<string | null> {
    const value = await this.store.getItemAsync(apiKeyStorageKey(providerId), this.storeOptions);
    return value && value.length > 0 ? value : null;
  }

  async setApiKey(providerId: string, apiKey: string): Promise<void> {
    const value = apiKey.trim();
    if (value.length === 0) {
      await this.deleteApiKey(providerId);
      return;
    }
    await this.store.setItemAsync(apiKeyStorageKey(providerId), value, this.storeOptions);
  }

  async deleteApiKey(providerId: string): Promise<void> {
    await this.store.deleteItemAsync(apiKeyStorageKey(providerId), this.storeOptions);
  }
}

/** Process-memory vault for tests and Storybook. Never use with real keys in fixtures. */
export class InMemoryKeyVault implements KeyVault {
  private readonly keys = new Map<string, string>();

  constructor(initial?: Readonly<Record<string, string>>) {
    if (initial) {
      for (const [id, key] of Object.entries(initial)) this.keys.set(id, key);
    }
  }

  async getApiKey(providerId: string): Promise<string | null> {
    return this.keys.get(providerId) ?? null;
  }

  async setApiKey(providerId: string, apiKey: string): Promise<void> {
    const value = apiKey.trim();
    if (value.length === 0) this.keys.delete(providerId);
    else this.keys.set(providerId, value);
  }

  async deleteApiKey(providerId: string): Promise<void> {
    this.keys.delete(providerId);
  }
}
