/** Polish UI copy for /settings/backup. */
export const backupStrings = {
  eyebrow: 'TWOJE DANE',
  title: 'Kopia zapasowa',
  description: 'Wszystkie dane są tylko na tym urządzeniu. Regularnie zapisuj kopię w bezpiecznym miejscu.',
  exportTitle: 'Eksport',
  exportDescription:
    'Plik JSON z profilem, agentami, skillami, rozmowami, pamięcią, feedbackiem, fiszkami i celami. Klucze API NIE są zapisywane w kopii.',
  exportButton: 'Eksportuj kopię',
  exportDone: 'Kopia gotowa — wybierz, gdzie ją zapisać.',
  exportDialog: 'Kopia zapasowa Mentorium Forge',
  importTitle: 'Przywracanie',
  importDescription: 'Przywrócenie ZASTĘPUJE wszystkie obecne dane na tym urządzeniu danymi z pliku.',
  importButton: 'Wybierz plik kopii',
  wrongFile: 'Wybierz plik kopii w formacie JSON.',
  previewTitle: 'Plik kopii jest poprawny',
  previewDescription: (exportedAt: string, schemaVersion: number, fileName: string) =>
    `${fileName} · utworzono ${exportedAt.slice(0, 16).replace('T', ' ')} · schemat v${schemaVersion}`,
  restoreButton: 'Zastąp dane kopią',
  cancel: 'Anuluj',
  confirmTitle: 'Zastąpić wszystkie dane?',
  confirmMessage:
    'Obecne dane (rozmowy, pamięć, fiszki, agenci…) zostaną usunięte i zastąpione kopią. Tej operacji nie można cofnąć.',
  confirm: 'Zastąp',
  restoreDone: 'Przywrócono dane z kopii.',
  keysNote: 'Klucze API nie są częścią kopii. Na nowym urządzeniu dodaj je ponownie w „Dostawcy AI”.',
  invalidTitle: 'Nie można użyć tego pliku',
} as const;
