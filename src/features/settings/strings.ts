/** Polish UI copy for the More tab and the shared settings chrome. */
export const settingsStrings = {
  more: {
    // Figma More 4:23563 page heading.
    eyebrow: 'TWOJA PRZESTRZEŃ',
    title: 'Więcej',
    description: 'Zarządzaj nauką, danymi i ustawieniami.',
    open: 'OTWÓRZ',
    profileTitle: 'Profil',
    profileFallbackName: 'Twój profil',
    profileDescription: (name: string | null) =>
      name ? `${name} · wygląd, język i cele nauki` : 'Imię, wygląd, język i cele nauki',
    providersTitle: 'Modele AI i integracje',
    providersNone: 'Brak dostawcy — dodaj go, aby rozmawiać z agentami',
    providersDescription: (count: number, defaultName: string | null) =>
      `${count} ${plural(count, 'dostawca', 'dostawców', 'dostawców')}` +
      (defaultName ? ` · domyślny: ${defaultName}` : ' · brak domyślnego'),
    memoryTitle: 'Pamięć',
    memoryDescription: (active: number, proposed: number) =>
      `${active} ${plural(active, 'aktywne wspomnienie', 'aktywne wspomnienia', 'aktywnych wspomnień')}` +
      (proposed > 0 ? ` · ${proposed} do zatwierdzenia` : ''),
    skillsTitle: 'Skille',
    skillsDescription: (total: number, active: number) =>
      `${total} ${plural(total, 'skill', 'skille', 'skilli')} · ${active} ${plural(active, 'aktywny', 'aktywne', 'aktywnych')}`,
    backupTitle: 'Kopia zapasowa',
    backupDescription: 'Eksport i przywracanie danych (bez kluczy API)',
    aboutEyebrow: 'O APLIKACJI',
    aboutTitle: 'Mentorium Forge',
    aboutDescription: (version: string) => `Wersja ${version} · dane tylko na tym urządzeniu`,
    loadError: 'Nie udało się wczytać podsumowania ustawień.',
  },
  common: {
    retry: 'Spróbuj ponownie',
    cancel: 'Anuluj',
    save: 'Zapisz',
    delete: 'Usuń',
    loading: 'Wczytywanie…',
    saved: 'Zapisano.',
    unknownError: 'Coś poszło nie tak. Spróbuj ponownie.',
  },
} as const;

/** Polish plural form: 1 → one, 2–4 (not 12–14) → few, else many. */
export function plural(count: number, one: string, few: string, many: string): string {
  if (count === 1) return one;
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export function errorMessage(error: unknown, fallback: string = settingsStrings.common.unknownError): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
