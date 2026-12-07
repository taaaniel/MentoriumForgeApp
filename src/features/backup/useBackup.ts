import { useCallback, useState } from 'react';

import { useAppServices } from '@/app-services';

import { pickTextFile, shareTextFile } from '../settings/fileTransfer';
import { errorMessage } from '../settings/strings';
import { backupStrings as t } from './strings';

export type RestoreState =
  | { readonly status: 'idle' }
  | { readonly status: 'ready'; readonly text: string; readonly fileName: string; readonly exportedAt: string; readonly schemaVersion: number }
  | { readonly status: 'invalid'; readonly error: string };

/** `mentorium-forge-backup-YYYY-MM-DD.json` (local date). */
export function backupFileName(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `mentorium-forge-backup-${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}.json`;
}

/**
 * View-model of /settings/backup, built on `services.backup` (BackupPort).
 * The backup never contains API keys (they live only in SecureStore).
 */
export function useBackup(now: () => Date = () => new Date()) {
  const { backup, notifyDataChanged } = useAppServices();
  const [busy, setBusy] = useState<'export' | 'pick' | 'restore' | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const [restore, setRestore] = useState<RestoreState>({ status: 'idle' });

  const exportBackup = useCallback(async () => {
    setBusy('export');
    setNotice(null);
    try {
      const json = await backup.exportJson();
      await shareTextFile({ fileName: backupFileName(now()), content: json, mimeType: 'application/json', uti: 'public.json', dialogTitle: t.exportDialog });
      setNotice({ tone: 'success', message: t.exportDone });
    } catch (e) {
      setNotice({ tone: 'error', message: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  }, [backup, now]);

  const pickBackup = useCallback(async () => {
    setBusy('pick');
    setNotice(null);
    try {
      const file = await pickTextFile({ mimeTypes: ['application/json', 'text/plain', 'application/octet-stream'] });
      if (!file) return;
      if (!/\.json$/i.test(file.name)) {
        setRestore({ status: 'invalid', error: t.wrongFile });
        return;
      }
      const result = backup.validateJson(file.text);
      setRestore(
        result.ok
          ? { status: 'ready', text: file.text, fileName: file.name, exportedAt: result.exportedAt, schemaVersion: result.schemaVersion }
          : { status: 'invalid', error: result.error },
      );
    } catch (e) {
      setNotice({ tone: 'error', message: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  }, [backup]);

  /** Destructive: call only after the user confirmed. */
  const restoreBackup = useCallback(async () => {
    if (restore.status !== 'ready') return;
    setBusy('restore');
    setNotice(null);
    try {
      await backup.restoreJson(restore.text);
      setRestore({ status: 'idle' });
      setNotice({ tone: 'success', message: t.restoreDone });
      notifyDataChanged();
    } catch (e) {
      setNotice({ tone: 'error', message: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  }, [backup, notifyDataChanged, restore]);

  return { busy, notice, restore, exportBackup, pickBackup, restoreBackup, cancelRestore: () => setRestore({ status: 'idle' }) };
}
