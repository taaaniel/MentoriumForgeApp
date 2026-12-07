import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';

import type { BackupPort } from '@/app-services';

import { pickTextFile, shareTextFile } from '../settings/fileTransfer';
import { createTestServices, renderWithServices } from '../settings/testing/renderWithServices';
import { BackupScreen } from './BackupScreen';
import { backupFileName } from './useBackup';

jest.mock('../settings/fileTransfer', () => ({
  pickTextFile: jest.fn(),
  shareTextFile: jest.fn(async () => undefined),
}));

function mockPort(overrides: Partial<BackupPort> = {}): BackupPort {
  return {
    exportJson: jest.fn(async () => '{"format":"mentorium-forge-backup"}'),
    validateJson: jest.fn(() => ({ ok: true as const, exportedAt: '2026-12-01T10:00:00.000Z', schemaVersion: 1 })),
    restoreJson: jest.fn(async () => undefined),
    ...overrides,
  };
}

beforeEach(() => jest.clearAllMocks());

describe('backup', () => {
  it('names the file by local date', () => {
    expect(backupFileName(new Date(2026, 11, 4))).toBe('mentorium-forge-backup-2026-12-04.json');
  });

  it('exports JSON through the port and shares it', async () => {
    const backup = mockPort();
    const { services } = createTestServices({ backup });
    await renderWithServices(<BackupScreen />, services);
    await fireEvent.press(await screen.findByTestId('backup-export'));
    await waitFor(() => expect(shareTextFile).toHaveBeenCalled());
    expect(jest.mocked(shareTextFile).mock.calls[0][0]).toMatchObject({
      content: '{"format":"mentorium-forge-backup"}',
      mimeType: 'application/json',
    });
    expect(await screen.findByText('Kopia gotowa — wybierz, gdzie ją zapisać.')).toBeOnTheScreen();
  });

  it('validates, asks for confirmation and restores', async () => {
    jest.mocked(pickTextFile).mockResolvedValue({ name: 'kopia.json', text: '{}' });
    const backup = mockPort();
    const { services } = createTestServices({ backup });
    const alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
      buttons?.find((b) => b.style === 'destructive')?.onPress?.();
    });
    await renderWithServices(<BackupScreen />, services);
    await fireEvent.press(await screen.findByTestId('backup-pick'));
    expect(await screen.findByTestId('backup-preview')).toBeOnTheScreen();
    expect(backup.restoreJson).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('backup-restore'));
    expect(alert).toHaveBeenCalledWith('Zastąpić wszystkie dane?', expect.any(String), expect.any(Array));
    await waitFor(() => expect(backup.restoreJson).toHaveBeenCalledWith('{}'));
    expect(await screen.findByText('Przywrócono dane z kopii.')).toBeOnTheScreen();
    alert.mockRestore();
  });

  it('shows validation errors and never restores an invalid file', async () => {
    jest.mocked(pickTextFile).mockResolvedValue({ name: 'kopia.json', text: 'nope' });
    const backup = mockPort({ validateJson: jest.fn(() => ({ ok: false as const, error: 'Plik nie jest poprawnym JSON-em.' })) });
    const { services } = createTestServices({ backup });
    await renderWithServices(<BackupScreen />, services);
    await fireEvent.press(await screen.findByTestId('backup-pick'));
    expect(await screen.findByText('Plik nie jest poprawnym JSON-em.')).toBeOnTheScreen();
    expect(screen.queryByTestId('backup-restore')).not.toBeOnTheScreen();
  });

  it('reports port errors (e.g. backup unavailable)', async () => {
    const backup = mockPort({ exportJson: jest.fn(async () => Promise.reject(new Error('Kopia zapasowa jest niedostępna w tym trybie.'))) });
    const { services } = createTestServices({ backup });
    await renderWithServices(<BackupScreen />, services);
    await fireEvent.press(await screen.findByTestId('backup-export'));
    expect(await screen.findByText('Kopia zapasowa jest niedostępna w tym trybie.')).toBeOnTheScreen();
  });
});
