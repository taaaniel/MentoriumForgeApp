import { router } from 'expo-router';

import { ListItem } from '@/design-system';

import { OnboardingLayout } from '../components/OnboardingLayout';
import { onboardingStrings as t } from '../strings';
import { saveProfilePatch, useOnboardingStep } from '../useOnboardingNavigation';

/**
 * Permissions explanation only — nothing is requested here (voice and
 * notifications ask at first use). Finishing stamps onboardingCompletedAt.
 * Pending design: no dedicated Figma frame.
 */
export function PermissionsStepScreen() {
  const { saving, error, goBack, saveAndNext } = useOnboardingStep('permissions');
  return (
    <OnboardingLayout
      step="permissions"
      title={t.permissions.title}
      description={t.permissions.description}
      primaryLabel={t.permissions.finish}
      onPrimary={() =>
        void saveAndNext(
          (s) => saveProfilePatch(s, { onboardingCompletedAt: new Date().toISOString() }),
          () => router.replace('/(tabs)'),
        )
      }
      saving={saving}
      onBack={goBack}
      error={error}
    >
      <ListItem title={t.permissions.micTitle} description={t.permissions.micBody} />
      <ListItem title={t.permissions.notifTitle} description={t.permissions.notifBody} />
      <ListItem title={t.permissions.networkTitle} description={t.permissions.networkBody} />
    </OnboardingLayout>
  );
}
