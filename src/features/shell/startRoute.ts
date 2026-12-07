import type { Profile } from '@/domain';

export type StartRoute = '/onboarding' | '/(tabs)';

/** `/` redirect target: onboarding until the profile has completed it. */
export function resolveStartRoute(profile: Profile | null | undefined): StartRoute {
  return profile?.onboardingCompletedAt ? '/(tabs)' : '/onboarding';
}
