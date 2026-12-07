import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { useServiceQuery } from '@/app-services';
import { Button, ErrorMessage, IconButton, ProgressBar, Skeleton, useTheme, type IconButtonIcon } from '@/design-system';
import { Flashcard } from '@/design-system/components/organisms/Flashcard';
import { deckPath, type ReviewRating } from '@/domain';

import { Centered, Screen, TopBar } from '../conversation/ui/ScreenLayout';
import { getFlashcardScreenStyles } from './flashcardScreens.styles';
import { retentionPercent } from './reviewStats';
import { flashcardRoutes } from './routes';
import { flashcardStrings as t } from './strings';
import { useReviewSession } from './useReviewSession';

const RATINGS: readonly { rating: ReviewRating; icon: IconButtonIcon; tone: 'accent' | 'error' | 'success' }[] = [
  { rating: 'again', icon: 'x', tone: 'error' },
  { rating: 'hard', icon: 'repeat', tone: 'accent' },
  { rating: 'good', icon: 'check', tone: 'success' },
  { rating: 'easy', icon: 'star', tone: 'accent' },
];

/**
 * `/flashcards/review?deckId=` — Figma Flashcards front 4:23722, back 4:23742, result 4:23769:
 * deck chip + large front, "Pokaż odpowiedź", then answer and the four FSRS ratings.
 */
export function ReviewScreen({ deckId }: { readonly deckId?: string }) {
  const theme = useTheme();
  const styles = getFlashcardScreenStyles(theme);
  const session = useReviewSession({ deckId });
  const decks = useServiceQuery(({ repos }) => repos.flashcards.listDecks()).data;
  const { phase, current, position: { done, total }, previews } = session;
  const goBack = () => (router.canGoBack() ? router.back() : router.replace(flashcardRoutes.home()));
  const header = <TopBar title={t.reviewTitle} subtitle={phase === 'reviewing' ? t.progress(done, total) : undefined} onBack={goBack} backLabel={t.back} />;

  if (phase === 'loading') {
    return (
      <Screen scroll={false} header={header}>
        <Centered>
          <Skeleton label={t.loading} fullWidth />
        </Centered>
      </Screen>
    );
  }
  if (phase === 'error') {
    return (
      <Screen header={header}>
        <ErrorMessage title={t.loadError} description={session.error ?? undefined} action={{ label: t.retry, onPress: () => void session.reload() }} />
      </Screen>
    );
  }
  if (phase === 'finished' || !current) {
    const retention = retentionPercent(session.counts);
    return (
      <Screen header={header}>
        <View style={styles.card} testID="review-result">
          <Text style={styles.cardTitle} accessibilityRole="header">
            {total > 0 ? t.resultTitle : t.nothingToReview}
          </Text>
          {done > 0 ? (
            <>
              <Text style={styles.body}>{t.resultSummary(done, session.studyMinutes)}</Text>
              {retention !== null ? <Text style={styles.body}>{t.resultRetention(retention)}</Text> : null}
              <View style={styles.row}>
                {RATINGS.map(({ rating }) => (
                  <Text key={rating} style={styles.muted}>
                    {`${t.ratings[rating]}: ${session.counts[rating]}`}
                  </Text>
                ))}
              </View>
            </>
          ) : null}
          {session.nextLearningDueAt ? <Text style={styles.muted}>{t.nextLearning}</Text> : null}
        </View>
        {session.canUndo ? <Button label={t.undo} kind="ghost" onPress={session.undo} /> : null}
        <Button label={t.backToDecks} fullWidth disabled={session.busy} onPress={goBack} />
      </Screen>
    );
  }

  const entry = current;
  const card = entry.card;
  const footer = (
    <View style={[styles.stack, { paddingHorizontal: theme.spacing[20], paddingBottom: theme.spacing[12] }]}>
      {session.revealed ? (
        <View style={styles.ratings}>
          {RATINGS.map(({ rating, icon, tone }) => {
            const interval = previews.find((p) => p.rating === rating)?.label ?? '';
            return (
              <View key={rating} style={styles.rating}>
                <IconButton
                  icon={icon}
                  kind="outline"
                  tone={tone}
                  disabled={session.busy}
                  accessibilityLabel={interval ? t.ratingHint(t.ratings[rating], interval) : t.ratings[rating]}
                  onPress={() => session.rate(rating)}
                  testID={`rate-${rating}`}
                />
                <Text style={styles.ratingLabel}>{t.ratings[rating]}</Text>
                {interval ? <Text style={styles.ratingInterval}>{interval}</Text> : null}
              </View>
            );
          })}
        </View>
      ) : (
        <Button label={t.showAnswer} fullWidth disabled={session.busy} onPress={session.reveal} testID="review-reveal" />
      )}
      <View style={styles.row}>
        {session.canUndo ? <Button label={t.undo} kind="ghost" size="small" disabled={session.busy} onPress={session.undo} testID="review-undo" /> : null}
        <Button label={t.endReview} kind="ghost" size="small" disabled={session.busy} onPress={session.finish} testID="review-finish" />
      </View>
    </View>
  );

  return (
    <Screen header={header} footer={footer}>
      <ProgressBar value={done} max={Math.max(1, total)} accessibilityLabel={t.progressLabel} />
      <Flashcard
        deckLabel={decks ? deckPath(card.deckId, decks) : undefined}
        kind={card.type === 'code' ? 'code' : 'text'}
        codeLanguage={entry.rendered.codeLanguage}
        prompt={entry.rendered.prompt}
        answer={entry.rendered.answer}
        extra={entry.rendered.extra}
        revealed={session.revealed}
        testID="review-card"
      />
    </Screen>
  );
}
