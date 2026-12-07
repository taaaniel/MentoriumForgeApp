import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Button, EmptyState, ErrorMessage, Skeleton, useTheme } from '@/design-system';
import { GoalCard } from '@/design-system/components/organisms/GoalCard';
import type { Goal } from '@/domain';
import { toLocalDay } from '@/domain';
import { PageHeading } from '@/features/settings/components/SettingsLayout';

import { daysUntilDue, dueDay } from './goals';
import { PlanningScreen } from './PlanningScreen';
import { getPlanningStyles } from './planning.styles';
import { planningRoutes } from './routes';
import { planningStrings as t } from './strings';
import { useGoalsList } from './useGoals';

type Actions = ReturnType<typeof useGoalsList>;

function describe(goal: Goal): string | undefined {
  const parts: string[] = [];
  if (goal.description) parts.push(goal.description);
  if (goal.dueDate) {
    const days = daysUntilDue(goal, toLocalDay(new Date()));
    parts.push(days === null ? t.goals.due(dueDay(goal)) : `${t.goals.due(dueDay(goal))} (${t.goals.dueIn(days)})`);
  }
  parts.push(goal.source === 'ai' ? t.goals.sourceAi : t.goals.sourceUser);
  return parts.join(' · ');
}

function eyebrowFor(goal: Goal): string {
  if (goal.status === 'proposed') return t.goals.eyebrowProposed;
  if (goal.status === 'done') return t.goals.eyebrowDone;
  if (goal.status === 'archived') return t.goals.eyebrowArchived;
  return goal.horizon === 'short' ? t.goals.eyebrowShort : t.goals.eyebrowLong;
}

function Section({ title, goals, actions }: { title: string; goals: readonly Goal[]; actions: Actions }) {
  const styles = getPlanningStyles(useTheme());
  if (goals.length === 0) return null;
  return (
    <>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.stack}>
        {goals.map((goal) => {
          const open = () => router.push(planningRoutes.goal(goal.id));
          const overdue =
            goal.status === 'active' && (daysUntilDue(goal, toLocalDay(new Date())) ?? 0) < 0;
          return (
            <GoalCard
              key={goal.id}
              testID={`goal-${goal.id}`}
              eyebrow={eyebrowFor(goal)}
              title={goal.title}
              description={describe(goal)}
              statusLabel={goal.status === 'proposed' ? t.goals.statusProposed : overdue ? t.goals.overdue : undefined}
              statusTone={goal.status === 'proposed' ? 'warning' : 'error'}
              onPress={open}
              pressHint={t.goals.openHint}
              primaryAction={
                goal.status === 'proposed'
                  ? { label: t.goals.accept, onPress: () => void actions.setStatus(goal.id, 'active') }
                  : goal.status === 'active'
                    ? { label: t.goals.markDone, onPress: () => void actions.setStatus(goal.id, 'done') }
                    : { label: t.goals.restore, onPress: () => void actions.setStatus(goal.id, 'active') }
              }
              secondaryActions={
                goal.status === 'proposed'
                  ? [{ label: t.goals.reject, onPress: () => void actions.remove(goal.id) }]
                  : goal.status === 'active' || goal.status === 'done'
                    ? [{ label: t.goals.archive, onPress: () => void actions.setStatus(goal.id, 'archived') }]
                    : []
              }
            />
          );
        })}
      </View>
    </>
  );
}

/** `/goals` — Figma Goals 4:23815 + GoalCard 4:22980. Milestones: pending contract change. */
export function GoalsScreen() {
  const actions = useGoalsList();
  const { data, error, reload } = actions;
  const empty = data && data.proposed.length + data.active.length + data.done.length + data.archived.length === 0;
  return (
    <PlanningScreen headerTitle={t.goals.headerTitle} testID="goals-screen">
      <PageHeading eyebrow={t.goals.eyebrow} title={t.goals.title} description={t.goals.description} />
      <Button label={t.goals.add} kind="primary" fullWidth onPress={() => router.push(planningRoutes.newGoal)} />
      {!data && !error ? <Skeleton fullWidth /> : null}
      {error && !data ? (
        <ErrorMessage title={t.common.loadError} description={error} action={{ label: t.common.retry, onPress: reload }} />
      ) : null}
      {empty ? <EmptyState title={t.goals.emptyTitle} description={t.goals.emptyBody} /> : null}
      {data ? (
        <>
          <Section title={t.goals.proposedTitle} goals={data.proposed} actions={actions} />
          <Section title={t.goals.activeTitle} goals={data.active} actions={actions} />
          <Section title={t.goals.doneTitle} goals={data.done} actions={actions} />
          <Section title={t.goals.archivedTitle} goals={data.archived} actions={actions} />
        </>
      ) : null}
    </PlanningScreen>
  );
}
