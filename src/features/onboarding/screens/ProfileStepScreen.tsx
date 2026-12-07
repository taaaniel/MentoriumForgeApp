import { useState } from 'react';

import { useServiceQuery } from '@/app-services';
import { Input } from '@/design-system';

import { OnboardingLayout } from '../components/OnboardingLayout';
import { MAX_NAME_LENGTH, validateDisplayName } from '../steps';
import { onboardingStrings as t } from '../strings';
import { saveProfilePatch, useOnboardingStep } from '../useOnboardingNavigation';

export function ProfileStepScreen() {
  const { data: profile } = useServiceQuery((s) => s.repos.profile.get());
  if (profile === undefined) return null;
  return <ProfileForm initialName={profile?.displayName ?? ''} />;
}

function ProfileForm({ initialName }: { readonly initialName: string }) {
  const { saving, error, goBack, saveAndNext } = useOnboardingStep('profile');
  const [name, setName] = useState(initialName);
  const [touched, setTouched] = useState(false);

  const validation = validateDisplayName(name);
  const showError = touched && validation !== null;

  return (
    <OnboardingLayout
      step="profile"
      title={t.profile.title}
      description={t.profile.description}
      onPrimary={() => {
        setTouched(true);
        if (validation) return;
        void saveAndNext((s) => saveProfilePatch(s, { displayName: name.trim() }));
      }}
      saving={saving}
      onBack={goBack}
      error={error}
    >
      <Input
        label={t.profile.nameLabel}
        value={name}
        onChangeText={(v) => {
          setTouched(true);
          setName(v);
        }}
        maxLength={MAX_NAME_LENGTH}
        autoComplete="name"
        textContentType="givenName"
        returnKeyType="done"
        helperText={showError ? (validation ?? undefined) : t.profile.nameHelper}
        status={showError ? 'error' : 'default'}
        testID="onboarding-name"
      />
    </OnboardingLayout>
  );
}
