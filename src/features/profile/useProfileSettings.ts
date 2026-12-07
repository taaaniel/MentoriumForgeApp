import { useCallback, useState } from 'react';

import { useAppServices, useServiceQuery, type AppServices } from '@/app-services';
import type { AppLocale, Profile, ThemePreference } from '@/domain';

import { errorMessage } from '../settings/strings';
import { profileStrings as t } from './strings';

type ProfilePatch = Partial<Pick<Profile, 'displayName' | 'locale' | 'themePreference' | 'learningGoals'>>;

/** Patches the local profile, creating it first when onboarding has not written one yet. */
export async function patchProfile({ repos }: Pick<AppServices, 'repos'>, patch: ProfilePatch): Promise<Profile> {
  const existing = await repos.profile.get();
  if (existing) return repos.profile.update(patch);
  return repos.profile.upsert({
    displayName: patch.displayName ?? '',
    locale: patch.locale ?? 'pl',
    themePreference: patch.themePreference ?? 'system',
    learningGoals: patch.learningGoals ?? [],
    onboardingCompletedAt: null,
  });
}

export function validateDisplayName(name: string): string | null {
  const value = name.trim();
  if (!value) return t.nameRequired;
  if (value.length > 40) return t.nameTooLong;
  return null;
}

/** Adds/removes a goal (case-insensitive unique, trimmed). */
export function toggleGoal(goals: readonly string[], goal: string): string[] {
  const value = goal.trim();
  if (!value) return [...goals];
  const exists = goals.some((g) => g.toLowerCase() === value.toLowerCase());
  return exists ? goals.filter((g) => g.toLowerCase() !== value.toLowerCase()) : [...goals, value];
}

/**
 * View-model of /settings/profile. Theme and language apply immediately
 * (Figma 38:3919 "Zmiany widać od razu"); `notifyDataChanged()` makes the root
 * StoredThemeProvider re-read `profile.themePreference`.
 */
export function useProfileSettings() {
  const services = useAppServices();
  const query = useServiceQuery(({ repos }) => repos.profile.get());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = useCallback(
    async (patch: ProfilePatch): Promise<boolean> => {
      setSaving(true);
      setError(null);
      try {
        await patchProfile(services, patch);
        services.notifyDataChanged();
        return true;
      } catch (e) {
        setError(errorMessage(e));
        return false;
      } finally {
        setSaving(false);
      }
    },
    [services],
  );

  return {
    profile: query.data ?? null,
    loading: query.loading && query.data === undefined,
    loadError: query.error,
    reload: query.reload,
    error,
    saving,
    setTheme: (themePreference: ThemePreference) => save({ themePreference }),
    setLocale: (locale: AppLocale) => save({ locale }),
    setDisplayName: (displayName: string) => save({ displayName: displayName.trim() }),
    setGoals: (learningGoals: readonly string[]) => save({ learningGoals: [...learningGoals] }),
  };
}
