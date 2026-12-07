import { router } from 'expo-router';
import { View } from 'react-native';

import { Chip, EmptyState, ErrorMessage, ListItem, Skeleton } from '@/design-system';

import { knowledgeRoutes } from '../knowledge/routes';
import { knowledgeStrings } from '../knowledge/strings';
import { appRoutes } from '../conversation/routes';
import { PageHeader, Screen, SectionTitle, useScreenStyles } from '../conversation/ui/ScreenLayout';
import { describeItem, type HistoryItem } from './groupHistory';
import { historyStrings as t } from './strings';
import { useHistory } from './useHistory';

function open(item: HistoryItem) {
  const c = item.conversation;
  router.push(c.status === 'active' ? appRoutes.conversation(c.id) : appRoutes.feedback(c.id));
}

/**
 * Learn tab — Figma Learning (4:23454) header (eyebrow · H1 · subtitle) and
 * card list. Its Flashcards / Knowledge tree / Goals / Missions entries are
 * other features (not in this scope); session history + "Do przejrzenia" +
 * agent filter: pending design, built from ListItem + Chip.
 */
export function LearnScreen() {
  const styles = useScreenStyles();
  const history = useHistory();
  const view = history.view;

  return (
    <Screen edges={['top', 'left', 'right']}>
      <PageHeader eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />
      <ListItem
        eyebrow={knowledgeStrings.cardEyebrow}
        title={knowledgeStrings.cardTitle}
        description={knowledgeStrings.cardDescription}
        showChevron
        onPress={() => router.push(knowledgeRoutes.map)}
        testID="learn-knowledge"
      />
      <ListItem
        eyebrow={t.flashcardsEyebrow}
        title={t.flashcardsTitle}
        description={t.flashcardsDescription}
        showChevron
        onPress={() => router.push(appRoutes.flashcards())}
        testID="learn-flashcards"
      />
      {history.error && !view ? (
        <ErrorMessage title={t.loadError} description={history.error} action={{ label: t.retry, onPress: history.reload }} />
      ) : null}
      {!view && !history.error ? <Skeleton label={t.loading} fullWidth /> : null}
      {view && view.toReview.length > 0 ? (
        <>
          <SectionTitle>{t.toReview}</SectionTitle>
          {view.toReview.map((item) => (
            <ListItem
              key={`review-${item.conversation.id}`}
              eyebrow={item.agentName}
              title={item.conversation.title}
              description={t.toReviewCount(item.pendingSuggestions)}
              showChevron
              onPress={() => router.push(appRoutes.feedback(item.conversation.id))}
            />
          ))}
        </>
      ) : null}
      {view ? <SectionTitle>{t.history}</SectionTitle> : null}
      {history.agents.length > 1 ? (
        <View style={styles.row}>
          <Chip label={t.allAgents} selected={history.agentFilter === null} onPress={() => history.setAgentFilter(null)} />
          {history.agents.map((a) => (
            <Chip key={a.id} label={a.name} selected={history.agentFilter === a.id} onPress={() => history.setAgentFilter(a.id)} />
          ))}
        </View>
      ) : null}
      {view && view.groups.length === 0 ? (
        <EmptyState title={t.emptyTitle} description={t.emptyBody} action={{ label: t.goToAgents, onPress: () => router.push(appRoutes.agents()) }} />
      ) : null}
      {view?.groups.map((group) => (
        <View key={group.day} style={styles.stackTight}>
          <SectionTitle>{group.label}</SectionTitle>
          {group.items.map((item) => (
            <ListItem
              key={item.conversation.id}
              eyebrow={item.agentName}
              title={item.conversation.title}
              description={describeItem(item)}
              showChevron
              onPress={() => open(item)}
              testID={`history-${item.conversation.id}`}
            />
          ))}
        </View>
      ))}
    </Screen>
  );
}
