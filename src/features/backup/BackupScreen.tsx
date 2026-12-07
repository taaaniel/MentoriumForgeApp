import { Alert } from 'react-native';

import { Button, ErrorMessage } from '@/design-system';

import { Notice, PageHeading, SettingsScreen, SettingsSection, WrapRow } from '../settings/components/SettingsLayout';
import { backupStrings as t } from './strings';
import { useBackup } from './useBackup';

/**
 * /settings/backup — PENDING DESIGN (Figma Settings 4:23840 only has an
 * "Eksport danych" row). Export shares a JSON file; restore = pick → validate →
 * confirm destructive replace → restore → notifyDataChanged.
 */
export function BackupScreen() {
  const vm = useBackup();
  const { restore } = vm;

  const confirmRestore = () =>
    Alert.alert(t.confirmTitle, t.confirmMessage, [
      { text: t.cancel, style: 'cancel' },
      { text: t.confirm, style: 'destructive', onPress: () => void vm.restoreBackup() },
    ]);

  return (
    <SettingsScreen testID="backup-screen">
      <PageHeading eyebrow={t.eyebrow} title={t.title} description={t.description} />

      <SettingsSection title={t.exportTitle} description={t.exportDescription}>
        <Button label={t.exportButton} showArrow={false} loading={vm.busy === 'export'} disabled={vm.busy !== null && vm.busy !== 'export'} onPress={vm.exportBackup} testID="backup-export" />
      </SettingsSection>

      <SettingsSection title={t.importTitle} description={t.importDescription}>
        <Button label={t.importButton} kind="outline" showArrow={false} loading={vm.busy === 'pick'} disabled={vm.busy !== null && vm.busy !== 'pick'} onPress={vm.pickBackup} testID="backup-pick" />
        <Notice message={t.keysNote} />
      </SettingsSection>

      {restore.status === 'ready' ? (
        <SettingsSection
          title={t.previewTitle}
          description={t.previewDescription(restore.exportedAt, restore.schemaVersion, restore.fileName)}
          testID="backup-preview"
        >
          <WrapRow>
            <Button label={t.restoreButton} kind="destructive" showArrow={false} loading={vm.busy === 'restore'} onPress={confirmRestore} testID="backup-restore" />
            <Button label={t.cancel} kind="ghost" showArrow={false} onPress={vm.cancelRestore} />
          </WrapRow>
        </SettingsSection>
      ) : null}
      {restore.status === 'invalid' ? (
        <ErrorMessage title={t.invalidTitle} description={restore.error} action={{ label: t.cancel, onPress: vm.cancelRestore }} testID="backup-invalid" />
      ) : null}

      <Notice message={vm.notice?.message} tone={vm.notice?.tone} testID="backup-notice" />
    </SettingsScreen>
  );
}
