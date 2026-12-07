import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Badge, Button, ErrorMessage, Input, ListItem, ProgressBar, Skeleton, useTheme } from '@/design-system';
import { appRoutes } from '@/features/conversation/routes';
import { PlanningScreen } from '@/features/planning/PlanningScreen';
import { PageHeading } from '@/features/settings/components/SettingsLayout';

import { getKnowledgeStyles } from './knowledge.styles';
import { knowledgeRoutes } from './routes';
import { masteryStatus, parseScore } from './knowledgeTree';
import { knowledgeStrings } from './strings';
import { useTopicDetails } from './useKnowledge';

const t = knowledgeStrings.detail;
const BADGE_STATUS = { mastered: 'success', learning: 'warning', todo: 'info' } as const;

export interface TopicDetailScreenProps {
  readonly topicId: string;
}

export function TopicDetailScreen({ topicId }: TopicDetailScreenProps) {
  const theme = useTheme();
  const styles = getKnowledgeStyles(theme);
  const { data, error, loading, reload, rate, remove } = useTopicDetails(topicId);
  const [score, setScore] = useState('');
  const [note, setNote] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const submit = async () => {
    const value = parseScore(score);
    if (value === null) {
      setFieldError(t.scoreError);
      return;
    }
    setFieldError(null);
    setActionError(null);
    setBusy(true);
    try {
      await rate(value, note.trim());
      setScore('');
      setNote('');
    } catch {
      setActionError(t.saveError);
    } finally {
      setBusy(false);
    }
  };

  const del = async () => {
    setActionError(null);
    try {
      await remove();
      if (router.canGoBack()) router.back();
      else router.replace(knowledgeRoutes.map);
    } catch {
      setActionError(t.deleteError);
    }
  };

  if (!data) {
    return (
      <PlanningScreen headerTitle={t.headerTitle} testID="topic-screen">
        {error ? (
          <ErrorMessage
            title={knowledgeStrings.loadError}
            description={error}
            action={{ label: knowledgeStrings.retry, onPress: reload }}
          />
        ) : loading ? (
          <Skeleton label={knowledgeStrings.loading} fullWidth />
        ) : (
          <ErrorMessage title={t.notFound} description="" />
        )}
      </PlanningScreen>
    );
  }

  const { topic, ratings, mistakes, conversations, flashcards } = data;
  const status = masteryStatus(topic.mastery);
  return (
    <PlanningScreen headerTitle={t.headerTitle} testID="topic-screen">
      <PageHeading eyebrow={t.pathLabel} title={topic.name} description={topic.path.join(' › ')} />

      <View style={styles.card}>
        <Text style={styles.cardTitle} accessibilityRole="header">
          {t.masteryTitle}
        </Text>
        <ProgressBar value={topic.mastery} accessibilityLabel={knowledgeStrings.masteryLabel(topic.name)} />
        <View style={styles.chips}>
          <Badge label={`${knowledgeStrings.mastery(topic.mastery)} · ${knowledgeStrings.status[status]}`} status={BADGE_STATUS[status]} />
        </View>
        <Text style={styles.bodySmall}>
          {t.nextReview}: {topic.nextReviewAt ? knowledgeStrings.date(topic.nextReviewAt) : knowledgeStrings.notScheduled}
        </Text>
      </View>

      <Text style={styles.sectionTitle} accessibilityRole="header">
        {t.ratingsTitle}
      </Text>
      <View style={styles.card}>
        {ratings.length === 0 ? <Text style={styles.bodySmall}>{t.noRatings}</Text> : null}
        {[...ratings].reverse().map((r) => (
          <View key={r.id}>
            <Text style={styles.body}>
              {t.ratingLine(r.score, r.source === 'ai' ? t.sourceAi : t.sourceUser, r.createdAt)}
            </Text>
            {r.note ? <Text style={styles.bodySmall}>{r.note}</Text> : null}
          </View>
        ))}
      </View>

      <Text style={styles.sectionTitle} accessibilityRole="header">
        {t.mistakesTitle}
      </Text>
      <View style={styles.card}>
        {mistakes.length === 0 ? <Text style={styles.bodySmall}>{t.noMistakes}</Text> : null}
        {mistakes.map((m) => (
          <View key={m.key}>
            <Text style={styles.body}>{m.text}</Text>
            {m.correction ? <Text style={styles.bodySmall}>{t.correction(m.correction)}</Text> : null}
          </View>
        ))}
      </View>

      <Text style={styles.sectionTitle} accessibilityRole="header">
        {t.sessionsTitle}
      </Text>
      <View style={styles.stack}>
        {conversations.length === 0 ? <Text style={styles.bodySmall}>{t.noSessions}</Text> : null}
        {conversations.map((c) => (
          <ListItem
            key={c.id}
            title={c.title}
            showChevron
            accessibilityHint={t.sessionHint}
            onPress={() => router.push(appRoutes.feedback(c.id))}
            testID={`topic-session-${c.id}`}
          />
        ))}
      </View>

      <Text style={styles.sectionTitle} accessibilityRole="header">
        {t.flashcardsTitle}
      </Text>
      <ListItem
        title={t.flashcardsCount(flashcards.length)}
        showChevron
        accessibilityHint={t.openFlashcards}
        onPress={() => router.push(appRoutes.flashcards())}
        testID="topic-flashcards"
      />

      <Text style={styles.sectionTitle} accessibilityRole="header">
        {t.rateTitle}
      </Text>
      <View style={styles.card}>
        <Text style={styles.bodySmall}>{t.rateHelper}</Text>
        <Input
          label={t.scoreLabel}
          value={score}
          onChangeText={setScore}
          keyboardType="number-pad"
          maxLength={3}
          status={fieldError ? 'error' : 'default'}
          helperText={fieldError ?? undefined}
          testID="topic-score"
        />
        <Input label={t.noteLabel} value={note} onChangeText={setNote} testID="topic-note" />
        {actionError ? <Text style={styles.error}>{actionError}</Text> : null}
        <Button label={busy ? t.saving : t.save} fullWidth disabled={busy} onPress={() => void submit()} testID="topic-rate" />
      </View>

      <Text style={styles.bodySmall}>{t.deleteHint}</Text>
      <Button label={t.delete} kind="outline" fullWidth onPress={() => void del()} testID="topic-delete" />
    </PlanningScreen>
  );
}
