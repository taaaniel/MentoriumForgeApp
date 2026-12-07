import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { SecureStoreKeyVault, type KeyVault } from '../ai';
import Constants from 'expo-constants';

import { exportBackup, importBackup, validateBackup } from '../data/backup';
import { createRepositories } from '../data/createRepositories';
import type { AppDatabase } from '../data/db/types';
import { migrateDatabase, openDatabase } from '../data/db/client';
import {
  analyzeConversation,
  createConversationService,
  createFeedbackService,
  createMemoryService,
  ensureDefaults,
  type AnalysisResult,
  type ConversationService,
  type FeedbackService,
  type MemoryService,
  type Repositories,
} from '../domain';
import { createProviderResolver, type ProviderResolver } from './providerResolver';

/**
 * Composition root: wires SQLite repositories, SecureStore key vault, the LLM
 * provider resolver and the domain services. Screens get everything from
 * `useAppServices()`; nothing below imports Expo/SQLite directly.
 */
export interface AppServices {
  readonly repos: Repositories;
  readonly keyVault: KeyVault;
  readonly resolveProvider: ProviderResolver;
  readonly conversations: ConversationService;
  readonly feedback: FeedbackService;
  readonly memory: MemoryService;
  analyze(conversationId: string, options?: { signal?: AbortSignal }): Promise<AnalysisResult>;
  readonly backup: BackupPort;
  /** Increments after any write a screen wants others to see (cheap global refresh signal). */
  readonly dataVersion: number;
  notifyDataChanged(): void;
}

/** Backup/restore of all local data. API keys are never included (they live in SecureStore). */
export interface BackupPort {
  /** Serialized backup JSON (pretty-printed). */
  exportJson(): Promise<string>;
  /** Validates text; returns a summary without changing data. */
  validateJson(text: string): { ok: true; exportedAt: string; schemaVersion: number } | { ok: false; error: string };
  /** Replaces ALL local data with the backup (single transaction, all-or-nothing). */
  restoreJson(text: string): Promise<void>;
}

function parseBackupText(text: string) {
  try {
    return validateBackup(JSON.parse(text) as unknown);
  } catch {
    return { ok: false as const, error: 'Plik nie jest poprawnym JSON-em.' };
  }
}

export function createBackupPort(db: AppDatabase | null): BackupPort {
  const requireDb = (): AppDatabase => {
    if (!db) throw new Error('Kopia zapasowa jest niedostępna w tym trybie.');
    return db;
  };
  return {
    async exportJson() {
      const file = await exportBackup(requireDb(), { appVersion: Constants.expoConfig?.version ?? '0.0.0' });
      return JSON.stringify(file, null, 2);
    },
    validateJson(text) {
      const result = parseBackupText(text);
      return result.ok
        ? { ok: true, exportedAt: result.backup.exportedAt, schemaVersion: result.backup.schemaVersion }
        : { ok: false, error: result.error };
    },
    async restoreJson(text) {
      const result = parseBackupText(text);
      if (!result.ok) throw new Error(result.error);
      await importBackup(requireDb(), result.backup, { mode: 'replace' });
    },
  };
}

export function buildAppServices(
  repos: Repositories,
  keyVault: KeyVault,
  fetchFn: typeof fetch,
  db: AppDatabase | null = null,
) {
  const resolveProvider = createProviderResolver({ providers: repos.providers, keyVault, fetch: fetchFn });
  return {
    repos,
    keyVault,
    resolveProvider,
    conversations: createConversationService({ repos, resolveProvider }),
    feedback: createFeedbackService(repos),
    memory: createMemoryService(repos),
    backup: createBackupPort(db),
    analyze: (conversationId: string, options?: { signal?: AbortSignal }) =>
      analyzeConversation({ repos, resolveProvider }, conversationId, options),
  };
}

type BootState =
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly error: string }
  | { readonly status: 'ready'; readonly services: ReturnType<typeof buildAppServices> };

const AppServicesContext = createContext<AppServices | null>(null);

export interface AppServicesProviderProps {
  readonly children: ReactNode;
  readonly loading: ReactNode;
  readonly renderError: (message: string, retry: () => void) => ReactNode;
  /** Tests/Storybook inject prebuilt services (e.g. in-memory repositories). */
  readonly services?: ReturnType<typeof buildAppServices>;
}

async function boot() {
  const db = await openDatabase();
  await migrateDatabase(db);
  const repos = createRepositories(db);
  await ensureDefaults(repos);
  return buildAppServices(repos, new SecureStoreKeyVault(), fetch, db);
}

export function AppServicesProvider({ children, loading, renderError, services }: AppServicesProviderProps) {
  const [state, setState] = useState<BootState>(
    services ? { status: 'ready', services } : { status: 'loading' },
  );
  const [attempt, setAttempt] = useState(0);
  const [dataVersion, setDataVersion] = useState(0);

  useEffect(() => {
    if (services) return;
    let cancelled = false;
    boot()
      .then((built) => {
        if (!cancelled) setState({ status: 'ready', services: built });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({ status: 'error', error: error instanceof Error ? error.message : String(error) });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [attempt, services]);

  const notifyDataChanged = useCallback(() => setDataVersion((v) => v + 1), []);
  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((a) => a + 1);
  }, []);

  const value = useMemo<AppServices | null>(
    () => (state.status === 'ready' ? { ...state.services, dataVersion, notifyDataChanged } : null),
    [state, dataVersion, notifyDataChanged],
  );

  if (state.status === 'loading') return <>{loading}</>;
  if (state.status === 'error') return <>{renderError(state.error, retry)}</>;
  return <AppServicesContext.Provider value={value}>{children}</AppServicesContext.Provider>;
}

export function useAppServices(): AppServices {
  const value = useContext(AppServicesContext);
  if (!value) throw new Error('useAppServices must be used inside <AppServicesProvider>.');
  return value;
}

/**
 * Loads async data from services and reloads when `deps` or the global
 * dataVersion change. Returns { data, error, loading, reload }.
 */
export function useServiceQuery<T>(
  load: (services: AppServices) => Promise<T>,
  deps: readonly unknown[] = [],
): { data: T | undefined; error: string | null; loading: boolean; reload: () => void } {
  const services = useAppServices();
  const [tick, setTick] = useState(0);
  const key = JSON.stringify([services.dataVersion, tick, ...deps]);
  const [result, setResult] = useState<{ key: string; data?: T; error: string | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    load(services)
      .then((data) => {
        if (!cancelled) setResult({ key, data, error: null });
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setResult((prev) => ({ key, data: prev?.data, error: e instanceof Error ? e.message : String(e) }));
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return {
    data: result?.data,
    error: result?.error ?? null,
    loading: result?.key !== key,
    reload: () => setTick((t) => t + 1),
  };
}
