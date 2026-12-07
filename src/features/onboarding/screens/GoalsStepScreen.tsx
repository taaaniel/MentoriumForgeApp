import { useState } from 'react';
import { View } from 'react-native';

import { useServiceQuery } from '@/app-services';
import { Chip, Input, useTheme } from '@/design-system';

import { OnboardingLayout } from '../components/OnboardingLayout';
import { getOnboardingStyles } from '../onboarding.styles';
import { composeGoals, GOAL_OPTIONS, MAX_CUSTOM_GOAL_LENGTH, splitGoals, toggleGoal } from '../steps';
import { onboardingStrings as t } from '../strings';
import { saveProfilePatch, useOnboardingStep } from '../useOnboardingNavigation';

/**
 * Learning goals (multi-select chips). Figma Learning preferences 4:23289 shows
 * preset plan cards; the MVP brief asks for multi-select goal chips — chips +
 * "Inne" free text are pending design confirmation.
 */
export function GoalsStepScreen() {
  const { data: profile } = useServiceQuery((s) => s.repos.profile.get());
  if (profile === undefined) return null;
  return <GoalsForm initialGoals={profile?.learningGoals ?? []} />;
}

function GoalsForm({ initialGoals }: { readonly initialGoals: readonly string[] }) {
  const theme = useTheme();
  const styles = getOnboardingStyles(theme);
  const { saving, error, goBack, goNext, saveAndNext } = useOnboardingStep('goals');
  const [initial] = useState(() => splitGoals(initialGoals));
  const [selected, setSelected] = useState<string[]>(initial.selected);
  const [otherOn, setOtherOn] = useState(initial.custom.length > 0);
  const [custom, setCustom] = useState(initial.custom);

  const goals = composeGoals(selected, otherOn ? custom : '');

  return (
    <OnboardingLayout
      step="goals"
      title={t.goals.title}
      description={t.goals.description}
      onPrimary={() => void saveAndNext((s) => saveProfilePatch(s, { learningGoals: goals }))}
      saving={saving}
      onBack={goBack}
      onSkip={goNext}
      error={error}
    >
      <View style={styles.chips}>
        {GOAL_OPTIONS.map((option) => (
          <Chip
            key={option}
            label={option}
            selected={selected.includes(option)}
            onPress={() => setSelected((prev) => toggleGoal(prev, option))}
          />
        ))}
        <Chip label={t.goals.other} selected={otherOn} onPress={() => setOtherOn((v) => !v)} />
      </View>
      {otherOn ? (
        <Input
          label={t.goals.otherLabel}
          value={custom}
          onChangeText={setCustom}
          maxLength={MAX_CUSTOM_GOAL_LENGTH}
          helperText={t.goals.otherHelper}
        />
      ) : null}
    </OnboardingLayout>
  );
}
