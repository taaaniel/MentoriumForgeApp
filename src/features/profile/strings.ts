import type { AppLocale, ThemePreference } from '@/domain';

/** Polish UI copy for /settings/profile (Figma Preferences 38:3919). */
export const profileStrings = {
  eyebrow: 'USTAWIENIA',
  title: 'Profil i wygląd',
  description: 'Wybierz język interfejsu i motyw aplikacji.',
  nameTitle: 'Profil',
  nameLabel: 'Imię lub pseudonim',
  nameHelper: 'Maks. 40 znaków',
  nameRequired: 'Podaj imię lub pseudonim.',
  nameTooLong: 'Maks. 40 znaków.',
  saveName: 'Zapisz imię',
  localeTitle: 'Język aplikacji',
  locales: { pl: 'Polski', en: 'English' } satisfies Record<AppLocale, string>,
  themeTitle: 'Motyw',
  themes: { system: 'Systemowy', light: 'Jasny', dark: 'Nocny' } satisfies Record<ThemePreference, string>,
  footnote: 'Zmiany widać od razu. Język lekcji pozostaje bez zmian.',
  goalsTitle: 'Cele nauki',
  goalsDescription: 'Zaznacz cele, nad którymi pracujesz.',
  goalPresets: ['Angielski', 'Rozmowy rekrutacyjne (Frontend)', '.NET i C#', 'Nauka do egzaminów'],
  goalLabel: 'Nowy cel',
  addGoal: 'Dodaj cel',
  saved: 'Zapisano.',
  loadError: 'Nie udało się wczytać profilu.',
} as const;
