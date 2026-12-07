import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button, EmptyState, ErrorMessage, ListItem, Skeleton, useTheme } from '@/design-system';
import { toLocalDay, type ActivityEntry } from '@/domain';

import {
  activeDaySet,
  buildMonthGrid,
  dayLabel,
  entriesOnDay,
  monthLabel,
  shiftMonth,
  WEEKDAYS_SHORT,
  type MonthRef,
} from './calendar';
import type { CalendarData } from './calendarData';
import { useCalendarData } from './calendarData';
import { PlanningScreen } from './PlanningScreen';
import { getPlanningStyles } from './planning.styles';
import { planningRoutes } from './routes';
import { planningStrings as t } from './strings';

const c = t.calendar;

function entryTitle(e: ActivityEntry, data: CalendarData): { eyebrow: string; title: string } {
  if (e.type === 'conversation') {
    return { eyebrow: c.typeConversation, title: (e.refId && data.conversationTitles.get(e.refId)) || c.unknownConversation };
  }
  if (e.type === 'habit') {
    return { eyebrow: c.typeHabit, title: (e.refId && data.habitTitles.get(e.refId)) || c.unknownHabit };
  }
  return { eyebrow: c.typeReview, title: c.reviews };
}

/** `/calendar` — Figma Calendar 13:2173. Real activity only; scheduling = a habit with a reminder. */
export function CalendarScreen() {
  const theme = useTheme();
  const styles = getPlanningStyles(theme);
  const today = toLocalDay(new Date());
  const [month, setMonth] = useState<MonthRef>({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) - 1 });
  const [selected, setSelected] = useState(today);
  const { data, error, reload } = useCalendarData(month);
  const weeks = useMemo(() => buildMonthGrid(month), [month]);
  const active = useMemo(() => activeDaySet(data?.entries ?? []), [data]);
  const dayEntries = data ? entriesOnDay(data.entries, selected) : [];

  return (
    <PlanningScreen headerTitle={c.headerTitle} testID="calendar-screen">
      <View style={styles.monthNav}>
        <Button label={c.prevGlyph} kind="outline" accessibilityLabel={c.prev} onPress={() => setMonth((m) => shiftMonth(m, -1))} testID="calendar-prev" />
        <Text style={styles.monthLabel} accessibilityRole="header">
          {monthLabel(month)}
        </Text>
        <Button label={c.nextGlyph} kind="outline" accessibilityLabel={c.next} onPress={() => setMonth((m) => shiftMonth(m, 1))} testID="calendar-next" />
      </View>
      <View style={styles.weekRow}>
        {WEEKDAYS_SHORT.map((w) => (
          <Text key={w} style={styles.weekday} accessibilityElementsHidden importantForAccessibility="no">
            {w}
          </Text>
        ))}
      </View>
      {weeks.map((week, wi) => (
        <View key={wi} style={styles.weekRow}>
          {week.map((day, di) => {
            if (!day) return <View key={di} style={styles.cell} />;
            const isToday = day === today;
            const isActive = active.has(day);
            const isSelected = day === selected;
            return (
              <Pressable
                key={day}
                style={styles.cell}
                accessibilityRole="button"
                accessibilityLabel={c.dayLabel(dayLabel(day), isActive, isToday)}
                accessibilityState={{ selected: isSelected }}
                onPress={() => setSelected(day)}
                testID={`calendar-day-${day}`}
              >
                <View style={[styles.dayBubble, isToday && styles.dayBubbleToday, isSelected && !isToday && styles.dayBubbleSelected]}>
                  <Text style={[styles.dayText, isToday && styles.dayTextToday]}>{Number(day.slice(8, 10))}</Text>
                </View>
                {isActive ? <View style={styles.marker} testID={`calendar-marker-${day}`} /> : null}
              </Pressable>
            );
          })}
        </View>
      ))}
      <Text style={styles.selectedTitle} accessibilityRole="header">
        {c.selected(dayLabel(selected), selected === today)}
      </Text>
      {!data && !error ? <Skeleton fullWidth /> : null}
      {error && !data ? (
        <ErrorMessage title={t.common.loadError} description={error} action={{ label: t.common.retry, onPress: reload }} />
      ) : null}
      {data && dayEntries.length === 0 ? (
        <EmptyState
          title={c.emptyDay}
          description={c.emptyHint}
          action={{ label: c.planAction, onPress: () => router.push(planningRoutes.newHabit) }}
        />
      ) : null}
      <View style={styles.stack}>
        {data
          ? dayEntries.map((e) => {
              const { eyebrow, title } = entryTitle(e, data);
              return <ListItem key={e.id} eyebrow={eyebrow} title={title} description={t.common.minutes(e.minutes)} />;
            })
          : null}
      </View>
      {data && dayEntries.length > 0 ? (
        <Button label={c.planAction} kind="outline" fullWidth onPress={() => router.push(planningRoutes.newHabit)} />
      ) : null}
    </PlanningScreen>
  );
}
