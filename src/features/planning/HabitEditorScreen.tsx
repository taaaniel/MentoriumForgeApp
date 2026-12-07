import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Button, Chip, ErrorMessage, Input, Skeleton, Switch, useTheme } from '@/design-system';
import type { Agent } from '@/domain';
import { PageHeading } from '@/features/settings/components/SettingsLayout';

import { PlanningScreen } from './PlanningScreen';
import { getPlanningStyles } from './planning.styles';
import { planningRoutes } from './routes';
import { planningStrings as t } from './strings';
import { useHabitsData } from './habitsData';
import type { HabitFormValues } from './habits';
import { EMPTY_HABIT_FORM, habitToForm, useHabitEditor } from './useHabitEditor';

const s = t.habitEditor;
const goBack = () => (router.canGoBack() ? router.back() : router.replace(planningRoutes.habits));

interface HabitFormProps {
  readonly habitId?: string;
  readonly initial: HabitFormValues;
  readonly agents: readonly Agent[];
}

function HabitForm({ habitId, initial, agents }: HabitFormProps) {
  const styles = getPlanningStyles(useTheme());
  const editor = useHabitEditor(habitId, initial);
  const { values, set, errors } = editor;
  const headerTitle = habitId ? s.editTitle : s.newTitle;

  return (
    <PlanningScreen headerTitle={headerTitle} testID="habit-editor">
      <PageHeading eyebrow={s.eyebrow} title={headerTitle} />
      <Input
        label={s.titleLabel}
        value={values.title}
        onChangeText={(v) => set('title', v)}
        status={errors.title ? 'error' : 'default'}
        helperText={errors.title}
        testID="habit-field-title"
      />
      <Text style={styles.fieldLabel}>{s.kindLabel}</Text>
      <View style={styles.row}>
        <Chip label={s.kindConversation} selected={values.kind === 'conversation'} onPress={() => set('kind', 'conversation')} />
        <Chip label={s.kindFlashcards} selected={values.kind === 'flashcards'} onPress={() => set('kind', 'flashcards')} />
      </View>
      {values.kind === 'conversation' ? (
        <>
          <Text style={styles.fieldLabel}>{s.agentLabel}</Text>
          {agents.length === 0 ? <Text style={styles.helper}>{s.noAgents}</Text> : null}
          <View style={styles.row}>
            {agents.map((a) => (
              <Chip key={a.id} label={a.name} selected={values.agentId === a.id} onPress={() => set('agentId', a.id)} />
            ))}
          </View>
          {errors.agentId ? <Text style={styles.error}>{errors.agentId}</Text> : null}
        </>
      ) : null}
      <Input
        label={s.minutesLabel}
        value={values.targetMinutes}
        onChangeText={(v) => set('targetMinutes', v)}
        keyboardType="number-pad"
        status={errors.targetMinutes ? 'error' : 'default'}
        helperText={errors.targetMinutes}
        testID="habit-field-minutes"
      />
      <Input
        label={s.reminderLabel}
        value={values.reminderTime}
        onChangeText={(v) => set('reminderTime', v)}
        keyboardType="numbers-and-punctuation"
        status={errors.reminderTime ? 'error' : 'default'}
        helperText={errors.reminderTime ?? s.reminderHelper}
        testID="habit-field-reminder"
      />
      <Switch label={s.activeLabel} value={values.isActive} onChange={(v) => set('isActive', v)} fullWidth />
      {editor.saveError ? <Text style={styles.error}>{editor.saveError}</Text> : null}
      <Button
        label={editor.saving ? t.common.saving : t.common.save}
        fullWidth
        disabled={editor.saving}
        onPress={() => void editor.save().then((r) => r !== null && goBack())}
        testID="habit-save"
      />
    </PlanningScreen>
  );
}

/** `/habits/edit?id=` — pending design: built from Input, Chip, Switch. */
export function HabitEditorScreen({ habitId }: { readonly habitId?: string }) {
  const { data, error } = useHabitsData();
  const headerTitle = habitId ? s.editTitle : s.newTitle;
  const heading = <PageHeading eyebrow={s.eyebrow} title={headerTitle} />;
  const existing = habitId ? data?.rows.find((r) => r.habit.id === habitId)?.habit : undefined;

  if (error || (habitId && data && !existing)) {
    return (
      <PlanningScreen headerTitle={headerTitle}>
        {heading}
        <ErrorMessage title={s.notFound} description={error ?? undefined} action={{ label: s.back, onPress: goBack }} />
      </PlanningScreen>
    );
  }
  if (!data) {
    return (
      <PlanningScreen headerTitle={headerTitle}>
        {heading}
        <Skeleton fullWidth />
      </PlanningScreen>
    );
  }
  return <HabitForm habitId={habitId} initial={existing ? habitToForm(existing) : EMPTY_HABIT_FORM} agents={data.agents} />;
}
