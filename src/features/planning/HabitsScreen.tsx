import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, EmptyState, ErrorMessage, Input, Skeleton, Switch, useTheme } from '@/design-system';
import { HabitCard } from '@/design-system/components/organisms/HabitCard';
import { PageHeading } from '@/features/settings/components/SettingsLayout';

import type { HabitRow } from './habitsData';
import { PlanningScreen } from './PlanningScreen';
import { getPlanningStyles } from './planning.styles';
import { planningRoutes } from './routes';
import { planningStrings as t } from './strings';
import { useHabitsScreen } from './useHabitsScreen';

function openHabit(row: HabitRow) {
  const { habit } = row;
  if (habit.kind === 'conversation' && habit.agentId) {
    router.push({ pathname: '/conversation/start', params: { agentId: habit.agentId } });
  } else {
    router.push('/learn');
  }
}

function QuietHoursCard({ screen }: { screen: ReturnType<typeof useHabitsScreen> }) {
  const styles = getPlanningStyles(useTheme());
  const [enabled, setEnabled] = useState(screen.quiet.enabled);
  const [start, setStart] = useState(screen.quiet.start);
  const [end, setEnd] = useState(screen.quiet.end);
  return (
    <View style={styles.card} testID="quiet-hours">
      <Text style={styles.fieldLabel} accessibilityRole="header">
        {t.quiet.title}
      </Text>
      <Text style={styles.helper}>{t.quiet.description}</Text>
      <Switch label={t.quiet.enabled} value={enabled} onChange={setEnabled} fullWidth testID="quiet-enabled" />
      {enabled ? (
        <>
          <Input label={t.quiet.start} value={start} onChangeText={setStart} keyboardType="numbers-and-punctuation" testID="quiet-start" />
          <Input
            label={t.quiet.end}
            value={end}
            onChangeText={setEnd}
            keyboardType="numbers-and-punctuation"
            status={screen.quietError ? 'error' : 'default'}
            helperText={screen.quietError ?? undefined}
            testID="quiet-end"
          />
        </>
      ) : null}
      {screen.suppressed > 0 && screen.quiet.enabled ? (
        <Text style={styles.helper}>{t.quiet.suppressed(screen.suppressed)}</Text>
      ) : null}
      <Button label={t.quiet.save} kind="outline" fullWidth onPress={() => void screen.saveQuiet({ enabled, start, end })} />
    </View>
  );
}

/** `/habits` — Figma HabitCard 4:22984; list/toggle/mark done/streak/reminders (full screen: pending design). */
export function HabitsScreen() {
  const styles = getPlanningStyles(useTheme());
  const screen = useHabitsScreen();
  const { data, error, reload } = screen;
  return (
    <PlanningScreen headerTitle={t.habits.headerTitle} testID="habits-screen">
      <PageHeading eyebrow={t.habits.eyebrow} title={t.habits.title} description={t.habits.description} />
      <Button label={t.habits.add} fullWidth onPress={() => router.push(planningRoutes.newHabit)} />
      {screen.message ? <Text style={styles.error}>{screen.message}</Text> : null}
      {!data && !error ? <Skeleton fullWidth /> : null}
      {error && !data ? (
        <ErrorMessage title={t.common.loadError} description={error} action={{ label: t.common.retry, onPress: reload }} />
      ) : null}
      {data && data.rows.length === 0 ? <EmptyState title={t.habits.emptyTitle} description={t.habits.emptyBody} /> : null}
      <View style={styles.stack}>
        {data?.rows.map((row) => {
          const { habit } = row;
          const done = row.doneToday;
          return (
            <HabitCard
              key={habit.id}
              testID={`habit-${habit.id}`}
              eyebrow={!habit.isActive ? t.habits.eyebrowInactive : done ? t.habits.eyebrowDone : t.habits.eyebrowTodo}
              title={habit.title}
              description={[
                t.habits.description_(habit.targetMinutes, habit.reminderTime),
                habit.kind === 'flashcards' ? t.habits.flashcards : row.agentName ? t.habits.agentLinked(row.agentName) : null,
              ]
                .filter(Boolean)
                .join(' · ')}
              statusLabel={t.habits.streak(row.streak)}
              statusTone={row.streak > 0 ? 'success' : 'info'}
              onPress={() => router.push(planningRoutes.habit(habit.id))}
              pressHint={t.habits.edit}
              activeToggle={{ label: t.habits.active, value: habit.isActive, onChange: (v) => void screen.setActive(habit.id, v) }}
              primaryAction={
                habit.isActive && !done
                  ? { label: t.habits.markDone, onPress: () => void screen.markDone(habit.id) }
                  : undefined
              }
              secondaryActions={habit.isActive ? [{ label: t.habits.start, onPress: () => openHabit(row) }] : []}
            />
          );
        })}
      </View>
      <QuietHoursCard key={`${screen.quiet.enabled}|${screen.quiet.start}|${screen.quiet.end}`} screen={screen} />
    </PlanningScreen>
  );
}
