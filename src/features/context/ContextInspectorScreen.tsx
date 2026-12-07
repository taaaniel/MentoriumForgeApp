import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { ErrorMessage, ProgressBar, Skeleton, StatisticCard } from '@/design-system';
import { FeedbackItem } from '@/design-system/components/organisms/FeedbackItem';

import { appRoutes } from '../conversation/routes';
import { PageHeader, Screen, SectionTitle, TopBar, useScreenStyles } from '../conversation/ui/ScreenLayout';
import { contextStrings as t } from './strings';
import { useContextInspection } from './useContextInspection';
import { markdownToPlainText } from './plainText';

/** `/context/[agentId]?conversationId=` — read-only Context Inspector (pending design; built from StatisticCard, ProgressBar, FeedbackItem). */
export function ContextInspectorScreen({ agentId, conversationId }: { readonly agentId: string; readonly conversationId?: string }) {
  const styles = useScreenStyles();
  const query = useContextInspection(agentId, conversationId);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace(appRoutes.agents()));
  const data = query.data;

  return (
    <Screen header={<TopBar title={t.eyebrow} onBack={goBack} backLabel={t.back} showBackLabel />}>
      <PageHeader title={conversationId ? t.titleConversation : t.titlePreview} subtitle={t.subtitle} />
      {query.error && !data ? <ErrorMessage title={t.loadError} description={query.error} action={{ label: t.retry, onPress: query.reload }} /> : null}
      {!data && !query.error ? <Skeleton label={t.loading} fullWidth /> : null}
      {data ? (
        <>
          <StatisticCard label={t.totals} value={t.tokensOf(data.totalTokens, data.budgetTokens)} caption={`${t.system}: ${data.systemTokens} · ${t.dropped(data.droppedItems)}`} />
          <ProgressBar
            value={Math.min(data.totalTokens, data.budgetTokens)}
            max={Math.max(1, data.budgetTokens)}
            accessibilityLabel={t.budgetLabel}
            accessibilityValueText={t.tokensOf(data.totalTokens, data.budgetTokens)}
          />
          {data.overBudget ? <ErrorMessage title={t.overBudget} /> : null}
          {data.sections.map((section) => (
            <FeedbackItem
              key={section.id}
              eyebrow={t.sectionMeta(section.priority, section.tokens, section.required)}
              title={section.title}
              description={section.items.length === 0 && section.dropped.length === 0 ? t.emptySection : undefined}
              testID={`context-section-${section.id}`}
            >
              {section.items.length > 0 ? (
                <View style={styles.stackTight}>
                  {section.items.map((item) => (
                    <Text key={item.key} style={styles.bullet} numberOfLines={8}>
                      {`• ${markdownToPlainText(item.text)}  (${t.itemTokens(item.tokens)})`}
                    </Text>
                  ))}
                </View>
              ) : null}
              {section.dropped.length > 0 ? (
                <View style={styles.stackTight}>
                  <Text style={styles.caption}>{t.droppedHeader}</Text>
                  {section.dropped.map((item) => (
                    <Text key={item.key} style={styles.muted} numberOfLines={4}>
                      {`– ${markdownToPlainText(item.text)}  (${t.itemTokens(item.tokens)})`}
                    </Text>
                  ))}
                </View>
              ) : null}
            </FeedbackItem>
          ))}
          <SectionTitle>{t.history}</SectionTitle>
          <View style={styles.stackTight}>
            <Text style={styles.body}>{t.historyIncluded(data.history.included, data.history.tokens)}</Text>
            <Text style={styles.muted}>{t.historyWindow(data.history.droppedByWindow)}</Text>
            <Text style={styles.muted}>{t.historyBudget(data.history.droppedByBudget)}</Text>
            <Text style={styles.muted}>{t.historySkipped(data.history.skippedIncomplete)}</Text>
          </View>
        </>
      ) : null}
    </Screen>
  );
}
