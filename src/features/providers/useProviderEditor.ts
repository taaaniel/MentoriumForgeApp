import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useState } from 'react';
import { useForm } from 'react-hook-form';

import { createProvider, type KeyVault, type LlmProvider } from '@/ai';
import { useAppServices, useServiceQuery } from '@/app-services';
import type { AiProviderConfig } from '@/domain';

import { errorMessage } from '../settings/strings';
import {
  defaultProviderFormValues,
  providerFormSchema,
  providerFormValuesFromConfig,
  toProviderInput,
  type ProviderFormValues,
} from './providerForm';
import { providerStrings } from './strings';

const t = providerStrings.form;

export interface EditorNotice {
  readonly tone: 'info' | 'success' | 'error';
  readonly message: string;
}

export type ProviderBusy = 'save' | 'models' | 'test' | 'default' | 'deleteKey' | 'remove' | null;

export interface ProviderEditorDeps {
  /** Injectable for tests; defaults to global fetch. */
  readonly fetch?: typeof fetch;
}

/**
 * Vault overlay: a key typed in the form (not yet saved) is used for probing
 * (models / connection test) without persisting it anywhere.
 */
function overlayVault(base: KeyVault, providerId: string, typedKey: string): KeyVault {
  const key = typedKey.trim();
  return {
    getApiKey: async (id) => (id === providerId && key ? key : base.getApiKey(id)),
    setApiKey: () => Promise.reject(new Error('read-only')),
    deleteApiKey: () => Promise.reject(new Error('read-only')),
  };
}

/**
 * View-model of the provider add/edit screen. API keys are written ONLY via
 * `keyVault.setApiKey` and are never read back into UI state (only "is saved").
 */
export interface ProviderRecord {
  readonly config: AiProviderConfig | null;
  readonly hasKey: boolean;
  /** Number of providers (only for new ones: the first becomes default). */
  readonly providerCount: number;
}

/** Loads the provider config and whether a key is stored (the key value never leaves this function). */
export function useProviderRecord(providerId: string | null) {
  return useServiceQuery<ProviderRecord>(
    async ({ repos: r, keyVault: vault }) => {
      if (!providerId) return { config: null, hasKey: false, providerCount: (await r.providers.list()).length };
      const config = await r.providers.get(providerId);
      const hasKey = config ? (await vault.getApiKey(config.id)) !== null : false;
      return { config, hasKey, providerCount: 0 };
    },
    [providerId],
  );
}

/**
 * Form state for a loaded record. Mount it with `key={config?.id ?? 'new'}` so
 * the defaults come from the record (no effect-driven reset).
 */
export function useProviderEditor(record: ProviderRecord, deps: ProviderEditorDeps = {}) {
  const { keyVault, repos, notifyDataChanged } = useAppServices();
  const fetchFn = deps.fetch ?? fetch;
  const config = record.config;
  const configId = config?.id ?? null;

  const form = useForm<ProviderFormValues>({
    resolver: zodResolver(providerFormSchema),
    defaultValues: config ? providerFormValuesFromConfig(config) : defaultProviderFormValues(),
    mode: 'onTouched',
  });

  const [busy, setBusy] = useState<ProviderBusy>(null);
  const [notice, setNotice] = useState<EditorNotice | null>(null);
  const [models, setModels] = useState<readonly string[] | null>(null);

  const run = useCallback(async <T,>(kind: Exclude<ProviderBusy, null>, task: () => Promise<T>): Promise<T | undefined> => {
    setBusy(kind);
    setNotice(null);
    try {
      return await task();
    } catch (error) {
      setNotice({ tone: 'error', message: errorMessage(error) });
      return undefined;
    } finally {
      setBusy(null);
    }
  }, []);

  /** Builds a provider from the current (unsaved) form values. */
  const probe = useCallback(async (): Promise<LlmProvider | null> => {
    const ok = await form.trigger(['kind', 'baseUrl']);
    if (!ok) return null;
    const values = form.getValues();
    const id = configId ?? 'draft';
    const draft: AiProviderConfig = {
      ...toProviderInput(values, config?.isDefault ?? false),
      id,
      createdAt: config?.createdAt ?? '',
      updatedAt: config?.updatedAt ?? '',
    };
    return createProvider(draft, {
      fetch: (input, init) => fetchFn(input, init),
      keyVault: overlayVault(keyVault, id, values.apiKey),
      appInfo: { title: 'Mentorium Forge' },
    });
  }, [config, configId, fetchFn, form, keyVault]);

  /** Saves config (+ key to the vault). Returns the saved provider id, or null when invalid/failed. */
  const save = useCallback(async (): Promise<string | null> => {
    let saved: string | null = null;
    await form.handleSubmit(async (values) => {
      const result = await run('save', async () => {
        const isFirst = !configId && record.providerCount === 0;
        const input = toProviderInput(values, config?.isDefault ?? isFirst);
        const next = configId ? await repos.providers.update(configId, input) : await repos.providers.create(input);
        if (isFirst) await repos.providers.setDefault(next.id);
        if (values.apiKey.trim()) await keyVault.setApiKey(next.id, values.apiKey);
        return next.id;
      });
      if (result) {
        saved = result;
        form.resetField('apiKey', { defaultValue: '' });
        setNotice({ tone: 'success', message: t.saved });
        notifyDataChanged();
      }
    })();
    return saved;
  }, [config, configId, form, keyVault, record.providerCount, notifyDataChanged, repos, run]);

  const fetchModels = useCallback(async () => {
    await run('models', async () => {
      const provider = await probe();
      if (!provider) return;
      const list = await provider.listModels();
      setModels(list);
      if (list.length === 0) setNotice({ tone: 'info', message: t.modelsEmpty });
    });
  }, [probe, run]);

  const testConnection = useCallback(async () => {
    await run('test', async () => {
      const provider = await probe();
      if (!provider) return;
      const result = await provider.testConnection();
      setNotice(
        result.ok
          ? { tone: 'success', message: t.testOk(result.latencyMs, result.models ? result.models.length : null) }
          : { tone: 'error', message: t.testFailed(result.error ?? '') },
      );
    });
  }, [probe, run]);

  const setDefault = useCallback(async () => {
    if (!configId) return;
    const done = await run('default', async () => {
      await repos.providers.setDefault(configId);
      return true;
    });
    if (done) {
      setNotice({ tone: 'success', message: t.defaultSet });
      notifyDataChanged();
    }
  }, [configId, notifyDataChanged, repos, run]);

  const deleteKey = useCallback(async () => {
    if (!configId) return;
    const done = await run('deleteKey', async () => {
      await keyVault.deleteApiKey(configId);
      return true;
    });
    if (done) {
      setNotice({ tone: 'success', message: t.keyDeleted });
      notifyDataChanged();
    }
  }, [configId, keyVault, notifyDataChanged, run]);

  /** Deletes the provider and its key. Returns true on success. */
  const remove = useCallback(async (): Promise<boolean> => {
    if (!configId) return false;
    const done = await run('remove', async () => {
      await keyVault.deleteApiKey(configId);
      await repos.providers.delete(configId);
      return true;
    });
    if (done) notifyDataChanged();
    return done === true;
  }, [configId, keyVault, notifyDataChanged, repos, run]);

  return {
    form,
    config,
    isNew: configId === null,
    hasKey: record.hasKey,
    busy,
    notice,
    models,
    save,
    fetchModels,
    testConnection,
    setDefault,
    deleteKey,
    remove,
  };
}
