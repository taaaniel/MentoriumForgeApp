import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Chip, ErrorMessage, Input, Skeleton, useTheme } from '@/design-system';
import type { GoalHorizon } from '@/domain';
import { PageHeading } from '@/features/settings/components/SettingsLayout';

import { dueDay, validateGoal, type GoalFormErrors } from './goals';
import { PlanningScreen } from './PlanningScreen';
import { getPlanningStyles } from './planning.styles';
import { planningRoutes } from './routes';
import { planningStrings as t } from './strings';
import { useGoalEditorData } from './useGoals';

const s = t.goalEditor;
const goBack = () => (router.canGoBack() ? router.back() : router.replace(planningRoutes.goals));

interface GoalFormProps {
  readonly goalId?: string;
  readonly initial: { title: string; description: string; horizon: GoalHorizon; due: string };
  readonly save: ReturnType<typeof useGoalEditorData>['save'];
  readonly remove: ReturnType<typeof useGoalEditorData>['remove'];
}

function GoalForm({ goalId, initial, save, remove }: GoalFormProps) {
  const styles = getPlanningStyles(useTheme());
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [horizon, setHorizon] = useState<GoalHorizon>(initial.horizon);
  const [due, setDue] = useState(initial.due);
  const [errors, setErrors] = useState<GoalFormErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const headerTitle = goalId ? s.editTitle : s.newTitle;

  const submit = async () => {
    const result = validateGoal({ title, description, horizon, dueDate: due }, { title: s.errTitle, dueDate: s.errDue });
    setErrors(result.errors);
    if (!result.value) return;
    setSaving(true);
    setSaveError(null);
    try {
      await save(result.value);
      goBack();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : t.common.saveError);
    } finally {
      setSaving(false);
    }
  };

  return (
    <PlanningScreen headerTitle={headerTitle} testID="goal-editor">
      <PageHeading eyebrow={s.eyebrow} title={headerTitle} />
      <Input
        label={s.titleLabel}
        value={title}
        onChangeText={setTitle}
        status={errors.title ? 'error' : 'default'}
        helperText={errors.title}
        testID="goal-field-title"
      />
      <Input label={s.descriptionLabel} value={description} onChangeText={setDescription} multiline testID="goal-field-description" />
      <Text style={styles.fieldLabel}>{s.horizonLabel}</Text>
      <View style={styles.row}>
        <Chip label={s.short} selected={horizon === 'short'} onPress={() => setHorizon('short')} />
        <Chip label={s.long} selected={horizon === 'long'} onPress={() => setHorizon('long')} />
      </View>
      <Input
        label={s.dueLabel}
        value={due}
        onChangeText={setDue}
        keyboardType="numbers-and-punctuation"
        status={errors.dueDate ? 'error' : 'default'}
        helperText={errors.dueDate ?? s.dueHelper}
        testID="goal-field-due"
      />
      <Text style={styles.helper}>{s.milestonesNote}</Text>
      {saveError ? <Text style={styles.error}>{saveError}</Text> : null}
      <Button label={saving ? t.common.saving : t.common.save} fullWidth disabled={saving} onPress={() => void submit()} />
      {goalId ? (
        <Button label={s.delete} kind="outline" fullWidth onPress={() => void remove().then(goBack)} testID="goal-delete" />
      ) : null}
    </PlanningScreen>
  );
}

/** `/goals/edit?id=` — Figma Add goal 13:3452 (field set built from existing Input/Chip). */
export function GoalEditorScreen({ goalId }: { readonly goalId?: string }) {
  const { data, error, loading, save, remove } = useGoalEditorData(goalId);
  const headerTitle = goalId ? s.editTitle : s.newTitle;
  const heading = <PageHeading eyebrow={s.eyebrow} title={headerTitle} />;

  if (goalId && error) {
    return (
      <PlanningScreen headerTitle={headerTitle}>
        {heading}
        <ErrorMessage title={t.common.loadError} description={error} action={{ label: s.back, onPress: goBack }} />
      </PlanningScreen>
    );
  }
  if (goalId && !loading && data === null) {
    return (
      <PlanningScreen headerTitle={headerTitle}>
        {heading}
        <ErrorMessage title={s.notFound} action={{ label: s.back, onPress: goBack }} />
      </PlanningScreen>
    );
  }
  if (goalId && !data) {
    return (
      <PlanningScreen headerTitle={headerTitle}>
        {heading}
        <Skeleton fullWidth />
      </PlanningScreen>
    );
  }
  const initial = data
    ? { title: data.title, description: data.description, horizon: data.horizon, due: dueDay(data) }
    : { title: '', description: '', horizon: 'short' as GoalHorizon, due: '' };
  return <GoalForm goalId={goalId} initial={initial} save={save} remove={remove} />;
}
