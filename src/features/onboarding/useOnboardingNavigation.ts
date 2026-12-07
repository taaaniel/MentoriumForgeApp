import { router } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAppServices, type AppServices } from '@/app-services';
import type { Profile } from '@/domain';

import { nextStep, previousStep, stepHref, type OnboardingStep } from './steps';
import { onboardingStrings } from './strings';

/** Creates the local profile on first write, otherwise patches it. */
export async function saveProfilePatch(
  services: Pick<AppServices, 'repos'>,
  patch: Partial<Pick<Profile, 'displayName' | 'learningGoals' | 'onboardingCompletedAt'>>,
): Promise<Profile> {
  const existing = await services.repos.profile.get();
  if (existing) return services.repos.profile.update(patch);
  return services.repos.profile.upsert({
    displayName: patch.displayName ?? '',
    locale: 'pl',
    themePreference: 'system',
    learningGoals: patch.learningGoals ?? [],
    onboardingCompletedAt: patch.onboardingCompletedAt ?? null,
  });
}

/**
 * Step navigation + "save, then advance". Every step persists before moving on,
 * so leaving the app mid-way keeps progress.
 */
export function useOnboardingStep(step: OnboardingStep) {
  const services = useAppServices();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const goNext = useCallback(() => {
    const next = nextStep(step);
    if (next) router.push(stepHref(next));
  }, [step]);

  const goBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    const prev = previousStep(step);
    if (prev) router.replace(stepHref(prev));
  }, [step]);

  /** Runs `save`, notifies other screens, then advances. Errors stay on the step. */
  const saveAndNext = useCallback(
    async (save: (s: AppServices) => Promise<unknown>, advance: () => void = goNext) => {
      setSaving(true);
      setError(null);
      try {
        await save(services);
        services.notifyDataChanged();
        advance();
      } catch (e: unknown) {
        setError(e instanceof Error && e.message ? e.message : onboardingStrings.saveError);
      } finally {
        setSaving(false);
      }
    },
    [goNext, services],
  );

  return { services, saving, error, setError, goNext, goBack, saveAndNext };
}
