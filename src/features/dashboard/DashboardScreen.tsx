import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Button,
  EmptyState,
  ErrorMessage,
  Icon,
  ListItem,
  ProgressBar,
  Skeleton,
  StatisticCard,
  useTheme,
} from '@/design-system';
import type { Habit } from '@/domain';

import { getDashboardStyles, PLAN_CHECK_ICON } from './dashboard.styles';
import { formatDays, formatShortDate } from './dashboardModel';
import { planningRoutes } from '@/features/planning/routes';
import { planningStrings } from '@/features/planning/strings';
import { dashboardStrings as t } from './strings';
import { useDashboard, type DashboardData, type DashboardPlanItem } from './useDashboard';

function startConversation(agentId: string) {
  router.push({ pathname: '/conversation/start', params: { agentId } });
}

function openHabit(habit: Habit) {
  if (habit.kind === 'conversation' && habit.agentId) startConversation(habit.agentId);
  else router.push('/learn');
}

function PlanRow({ item }: { readonly item: DashboardPlanItem }) {
  const theme = useTheme();
  const styles = getDashboardStyles(theme);
  const minutes = t.stats.minutes(item.habit.targetMinutes);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.habit.title}, ${minutes}, ${item.done ? t.plan.done : t.plan.todo}`}
      accessibilityState={{ checked: item.done }}
      onPress={() => openHabit(item.habit)}
      style={({ pressed }) => [styles.planRow, pressed && styles.planRowPressed]}
    >
      <View style={[styles.check, item.done && styles.checkDone]}>
        {item.done ? <Icon name="check" color={theme.colors.text.onAction} size={PLAN_CHECK_ICON} /> : null}
      </View>
      <Text style={styles.planLabel}>{item.habit.title}</Text>
      <Text style={styles.planMinutes}>{minutes}</Text>
    </Pressable>
  );
}

function PlanCard({ data }: { readonly data: DashboardData }) {
  const theme = useTheme();
  const styles = getDashboardStyles(theme);
  if (data.plan.length === 0) {
    return <EmptyState eyebrow={t.plan.title} title={t.plan.emptyTitle} description={t.plan.emptyBody} />;
  }
  const next = data.plan.find((p) => !p.done)?.habit ?? null;
  return (
    <View style={styles.card} testID="dashboard-plan">
      <View style={styles.planHeader}>
        <Text style={styles.planTitle} accessibilityRole="header">
          {t.plan.title}
        </Text>
        <Text style={styles.planCount}>{t.plan.progress(data.planDone, data.plan.length)}</Text>
      </View>
      <ProgressBar value={data.planPercent} accessibilityLabel={t.plan.progressLabel} />
      {data.plan.map((item) => (
        <PlanRow key={item.habit.id} item={item} />
      ))}
      <Button
        label={next ? t.plan.start : t.plan.allDone}
        showArrow={next !== null}
        disabled={next === null}
        fullWidth
        onPress={() => next && openHabit(next)}
      />
    </View>
  );
}

function DashboardContent({ data }: { readonly data: DashboardData }) {
  const theme = useTheme();
  const styles = getDashboardStyles(theme);
  return (
    <>
      <View style={styles.header}>
        <Text style={styles.date}>{data.dateLabel}</Text>
        <Text style={styles.greeting} accessibilityRole="header">
          {t.greeting(data.name)}
        </Text>
        <Text style={styles.subtitle}>{t.subtitle}</Text>
      </View>

      <PlanCard data={data} />

      <View style={styles.statsRow}>
        <View style={styles.statCell}>
          <StatisticCard variant="tile" icon="streak" label={t.stats.streak} value={formatDays(data.streakDays)} />
        </View>
        <View style={styles.statCell}>
          <StatisticCard
            variant="tile"
            icon="learning"
            label={t.stats.today}
            value={t.stats.minutes(data.minutesToday)}
          />
        </View>
        <View style={styles.statCell}>
          <StatisticCard variant="tile" icon="progress" label={t.stats.progress} value={`${data.planPercent}%`} />
        </View>
      </View>
      <StatisticCard label={t.stats.week} value={t.stats.minutes(data.minutesWeek)} caption={t.stats.weekCaption} />

      <Text style={styles.sectionTitle} accessibilityRole="header">
        {t.quickStart.title}
      </Text>
      {data.agents.length === 0 ? (
        <EmptyState
          title={t.quickStart.emptyTitle}
          description={t.quickStart.emptyBody}
          action={{ label: t.quickStart.emptyAction, onPress: () => router.push('/agents') }}
        />
      ) : (
        <View style={styles.stack}>
          {data.agents.map((agent) => (
            <Button
              key={agent.id}
              kind="outline"
              fullWidth
              showArrow
              label={t.quickStart.talk(agent.name)}
              onPress={() => startConversation(agent.id)}
            />
          ))}
        </View>
      )}

      <ListItem
        eyebrow={t.flashcards.eyebrow}
        title={data.proposedFlashcards > 0 ? t.flashcards.title(data.proposedFlashcards) : t.flashcards.none}
        description={t.flashcards.activeCount(data.activeFlashcards)}
        showChevron
        onPress={() => router.push('/learn')}
      />

      <Text style={styles.sectionTitle} accessibilityRole="header">
        {t.goals.title}
      </Text>
      {data.goals.length === 0 ? (
        <EmptyState title={t.goals.emptyTitle} description={t.goals.emptyBody} />
      ) : (
        <View style={styles.stack}>
          {data.goals.map((goal) => (
            <ListItem
              key={goal.id}
              eyebrow={goal.horizon === 'short' ? t.goals.eyebrowShort : t.goals.eyebrowLong}
              title={goal.title}
              description={goal.description || undefined}
              showChevron
              onPress={() => router.push(planningRoutes.goal(goal.id))}
            />
          ))}
        </View>
      )}
      <ListItem
        eyebrow={t.goals.title}
        title={planningStrings.goals.title}
        description={planningStrings.goals.description}
        showChevron
        onPress={() => router.push(planningRoutes.goals)}
        testID="dashboard-goals-link"
      />
      <ListItem
        eyebrow={planningStrings.habits.eyebrow}
        title={planningStrings.habits.title}
        description={planningStrings.habits.description}
        showChevron
        onPress={() => router.push(planningRoutes.habits)}
        testID="dashboard-habits-link"
      />

      <Text style={styles.sectionTitle} accessibilityRole="header">
        {t.recommendations.title}
      </Text>
      {data.recommendations.length === 0 && !data.nextLessonFocus ? (
        <EmptyState title={t.recommendations.emptyTitle} description={t.recommendations.emptyBody} />
      ) : (
        <View style={styles.stack}>
          {data.nextLessonFocus ? (
            <ListItem
              eyebrow={`${t.recommendations.nextLesson} · ${data.nextLessonFocus.agentName}`}
              title={data.nextLessonFocus.focus}
            />
          ) : null}
          {data.recommendations.map((rec) => (
            <ListItem key={rec} title={rec} />
          ))}
        </View>
      )}

      <Text style={styles.sectionTitle} accessibilityRole="header">
        {t.recent.title}
      </Text>
      {data.recent.length === 0 ? (
        <EmptyState title={t.recent.emptyTitle} description={t.recent.emptyBody} />
      ) : (
        <View style={styles.stack}>
          {data.recent.map(({ conversation, agentName }) => (
            <ListItem
              key={conversation.id}
              eyebrow={agentName ?? t.recent.unknownAgent}
              title={conversation.title}
              description={t.recent.meta(
                formatShortDate(conversation.startedAt),
                Math.round(conversation.durationSec / 60),
              )}
              showChevron
              onPress={() =>
                router.push({ pathname: '/conversation/[id]', params: { id: conversation.id } })
              }
            />
          ))}
        </View>
      )}
    </>
  );
}

/** Start tab. Figma Dashboard 4:23314 (light), 4:23909 (dark); widths 360 / 393 / 430. City card omitted (out of MVP). */
export function DashboardScreen() {
  const theme = useTheme();
  const styles = getDashboardStyles(theme);
  const { data, error, reload } = useDashboard();
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.column}>
          {data ? <DashboardContent data={data} /> : null}
          {!data && !error ? (
            <>
              <Skeleton fullWidth />
              <Skeleton fullWidth />
            </>
          ) : null}
          {error && !data ? (
            <ErrorMessage title={t.loadError} description={error} action={{ label: t.retry, onPress: reload }} />
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
