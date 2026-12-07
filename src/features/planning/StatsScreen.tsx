import { useState } from 'react';
import { Text, View } from 'react-native';

import { Chip, EmptyState, ErrorMessage, Skeleton, StatisticCard, useTheme } from '@/design-system';
import { PageHeading } from '@/features/settings/components/SettingsLayout';

import { PlanningScreen } from './PlanningScreen';
import { getPlanningStyles } from './planning.styles';
import { barRatio } from './stats';
import { useStats } from './statsData';
import { planningStrings as t } from './strings';

const s = t.stats;

/** `/stats` — Figma Progress 13:1970 (bar list instead of a chart library; City/missions are out of MVP). */
export function StatsScreen() {
  const styles = getPlanningStyles(useTheme());
  const { data, error, reload } = useStats();
  const [range, setRange] = useState<7 | 30>(7);
  const rows = data ? data.last30.slice(-range) : [];
  const max = Math.max(0, ...rows.map((r) => r.minutes));
  const total = rows.reduce((sum, r) => sum + r.minutes, 0);

  return (
    <PlanningScreen headerTitle={s.headerTitle} testID="stats-screen">
      <PageHeading eyebrow={s.eyebrow} title={s.title} description={s.description} />
      {!data && !error ? <Skeleton fullWidth /> : null}
      {error && !data ? (
        <ErrorMessage title={t.common.loadError} description={error} action={{ label: t.common.retry, onPress: reload }} />
      ) : null}
      {data && !data.hasAnyData ? <EmptyState title={s.emptyTitle} description={s.emptyBody} /> : null}
      {data ? (
        <>
          <View style={styles.row}>
            <View style={styles.statCell}>
              <StatisticCard label={s.streak} value={s.days(data.streakDays)} />
            </View>
            <View style={styles.statCell}>
              <StatisticCard label={s.sessions} value={String(data.sessions)} />
            </View>
            <View style={styles.statCell}>
              <StatisticCard label={s.avgScore} value={data.averageScore === null ? s.noScore : `${data.averageScore}/100`} />
            </View>
            <View style={styles.statCell}>
              <StatisticCard label={s.reviews} value={String(data.reviews)} />
            </View>
          </View>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            {s.minutesTitle}
          </Text>
          <View style={styles.row}>
            <Chip label={s.range7} selected={range === 7} onPress={() => setRange(7)} />
            <Chip label={s.range30} selected={range === 30} onPress={() => setRange(30)} />
          </View>
          <Text style={styles.helper}>{s.total(total)}</Text>
          <View style={styles.stack} testID="stats-bars">
            {rows.map((r) => (
              <View
                key={r.day}
                style={styles.barRow}
                accessible
                accessibilityLabel={s.barLabel(`${Number(r.day.slice(8, 10))}.${r.day.slice(5, 7)}`, r.minutes)}
              >
                <Text style={styles.barDay}>{`${Number(r.day.slice(8, 10))}.${r.day.slice(5, 7)}`}</Text>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { width: `${Math.round(barRatio(r.minutes, max) * 100)}%` }]} />
                </View>
                <Text style={styles.barValue}>{r.minutes}</Text>
              </View>
            ))}
          </View>
        </>
      ) : null}
    </PlanningScreen>
  );
}
