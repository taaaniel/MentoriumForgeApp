import { useState } from 'react';
import { Text, View } from 'react-native';

import { useServiceQuery } from '@/app-services';
import type { Habit } from '@/domain';
import { Chip, Input, ListItem, useTheme } from '@/design-system';

import { OnboardingLayout } from '../components/OnboardingLayout';
import { getOnboardingStyles } from '../onboarding.styles';
import { parseReminderTime, REMINDER_PRESETS } from '../steps';
import { onboardingStrings as t } from '../strings';
import { useOnboardingStep } from '../useOnboardingNavigation';

/**
 * Habit reminder time. Stores `reminderTime` on active habits only — notification
 * scheduling is a later stage (no fake scheduling). Pending design: Figma
 * "Schedule session" 13:3494 is a different flow.
 */
export function RemindersStepScreen() {
  const { data: habits } = useServiceQuery((s) => s.repos.habits.list());
  if (habits === undefined) return null;
  return <RemindersForm habits={habits} />;
}

function RemindersForm({ habits }: { readonly habits: readonly Habit[] }) {
  const theme = useTheme();
  const styles = getOnboardingStyles(theme);
  const { saving, error, goBack, goNext, saveAndNext } = useOnboardingStep('reminders');
  const active = habits.filter((h) => h.isActive);
  const [stored] = useState(() => active.find((h) => h.reminderTime)?.reminderTime ?? null);
  const [time, setTime] = useState(stored ?? REMINDER_PRESETS[2]);
  const [enabled, setEnabled] = useState(true);
  const [touched, setTouched] = useState(false);

  const parsed = parseReminderTime(time);
  const invalid = enabled && touched && parsed === null;

  const onNext = () => {
    setTouched(true);
    if (enabled && parsed === null) return;
    const value = enabled ? parsed : null;
    void saveAndNext(async (s) => {
      for (const habit of active) await s.repos.habits.update(habit.id, { reminderTime: value });
    });
  };

  return (
    <OnboardingLayout
      step="reminders"
      title={t.reminders.title}
      description={t.reminders.description}
      onPrimary={onNext}
      saving={saving}
      onBack={goBack}
      onSkip={goNext}
      error={error}
    >
      <View style={styles.chips}>
        {REMINDER_PRESETS.map((preset) => (
          <Chip
            key={preset}
            label={preset}
            selected={enabled && parsed === preset}
            onPress={() => {
              setEnabled(true);
              setTime(preset);
            }}
          />
        ))}
        <Chip label={t.reminders.none} selected={!enabled} onPress={() => setEnabled(false)} />
      </View>
      {enabled ? (
        <Input
          label={t.reminders.timeLabel}
          value={time}
          onChangeText={(v) => {
            setTouched(true);
            setTime(v);
          }}
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          status={invalid ? 'error' : 'default'}
          helperText={invalid ? t.reminders.invalidTime : undefined}
        />
      ) : null}
      <Text style={styles.muted}>{t.reminders.notice}</Text>
      {active.length > 0 ? <Text style={styles.sectionTitle}>{t.reminders.habitsTitle}</Text> : null}
      {active.map((habit) => (
        <ListItem key={habit.id} title={habit.title} description={`${habit.targetMinutes} min`} />
      ))}
    </OnboardingLayout>
  );
}
