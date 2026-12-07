import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { EmptyState, ErrorMessage, ListItem, Skeleton, useTheme } from '@/design-system';
import { PageHeading } from '@/features/settings/components/SettingsLayout';
import { PlanningScreen } from '@/features/planning/PlanningScreen';

import { getKnowledgeStyles } from './knowledge.styles';
import { knowledgeRoutes } from './routes';
import { knowledgeStrings as t } from './strings';
import { TopicRow } from './TopicRow';
import { useKnowledgeMap } from './useKnowledge';

/**
 * Knowledge Map — Figma 4:23786 heading ("Drzewo wiedzy" + subtitle) and status
 * language (Opanowane / W trakcie / Do nauki). Figma draws a prerequisite graph;
 * the indented expandable tree with mastery bars is PENDING DESIGN.
 */
export function KnowledgeScreen() {
  const theme = useTheme();
  const styles = getKnowledgeStyles(theme);
  const { rows, due, error, loading, reload, toggle, isEmpty, data } = useKnowledgeMap();
  const open = (id: string) => router.push(knowledgeRoutes.topic(id));

  return (
    <PlanningScreen headerTitle={t.headerTitle} testID="knowledge-screen">
      <PageHeading title={t.title} description={t.subtitle} />
      {error && !data ? (
        <ErrorMessage title={t.loadError} description={error} action={{ label: t.retry, onPress: reload }} />
      ) : null}
      {loading && !data && !error ? <Skeleton label={t.loading} fullWidth /> : null}
      {isEmpty ? <EmptyState title={t.emptyTitle} description={t.emptyBody} /> : null}
      {due.length > 0 ? (
        <>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            {t.dueTitle}
          </Text>
          <View style={styles.stack}>
            {due.map((topic) => (
              <ListItem
                key={topic.id}
                eyebrow={t.mastery(topic.mastery)}
                title={topic.path.join(' › ')}
                description={topic.nextReviewAt ? t.dueOn(topic.nextReviewAt) : t.notScheduled}
                showChevron
                onPress={() => open(topic.id)}
                testID={`due-${topic.id}`}
              />
            ))}
          </View>
        </>
      ) : null}
      {rows.length > 0 ? (
        <>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            {t.treeTitle}
          </Text>
          <View style={styles.stack}>
            {rows.map((row) => (
              <TopicRow key={row.topic.id} row={row} onToggle={toggle} onOpen={open} />
            ))}
          </View>
        </>
      ) : null}
    </PlanningScreen>
  );
}
