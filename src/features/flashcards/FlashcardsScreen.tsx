import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Chip, EmptyState, ErrorMessage, Input, ListItem, Skeleton, StatisticCard, useTheme } from '@/design-system';
import type { FlashcardExportFormat, Id } from '@/domain';

import { Screen, SectionTitle, TopBar } from '../conversation/ui/ScreenLayout';
import { retentionToPercentText } from './helpers';
import { getFlashcardScreenStyles } from './flashcardScreens.styles';
import { flashcardRoutes } from './routes';
import { flashcardStrings as t } from './strings';
import { useFlashcards } from './useFlashcards';

const FORMATS: readonly FlashcardExportFormat[] = ['anki-txt', 'csv', 'tsv', 'json', 'markdown'];

/** `/flashcards` — decks, stats, proposals, export and SRS settings. Layout from existing components (pending design: Figma only defines the review screens). */
export function FlashcardsScreen() {
  const theme = useTheme();
  const styles = getFlashcardScreenStyles(theme);
  const fc = useFlashcards();
  const o = fc.overview;
  const [format, setFormat] = useState<FlashcardExportFormat>('anki-txt');
  const [expandedDeck, setExpandedDeck] = useState<Id | null>(null);
  const [deckName, setDeckName] = useState('');
  const [parentId, setParentId] = useState<Id | null>(null);
  const [retentionDraft, setRetention] = useState<string | null>(null);
  const [newLimitDraft, setNewLimit] = useState<string | null>(null);
  const [reviewLimitDraft, setReviewLimit] = useState<string | null>(null);

  const settings = o?.settings;
  const retention = retentionDraft ?? (settings ? retentionToPercentText(settings.desiredRetention) : '');
  const newLimit = newLimitDraft ?? String(settings?.dailyNewLimit ?? '');
  const reviewLimit = reviewLimitDraft ?? String(settings?.dailyReviewLimit ?? '');

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/learn'));
  const due = o ? o.stats.queue.learning + o.stats.queue.review : 0;

  return (
    <Screen header={<TopBar title={t.title} subtitle={t.subtitle} onBack={goBack} backLabel={t.back} />}>
      {fc.error && !o ? <ErrorMessage title={t.loadError} description={fc.error} action={{ label: t.retry, onPress: fc.reload }} /> : null}
      {!o && !fc.error ? <Skeleton label={t.loading} fullWidth /> : null}
      {fc.actionError ? (
        <ErrorMessage title={t.actionErrorTitle} description={fc.actionError} action={{ label: t.dismiss, kind: 'ghost', onPress: fc.dismissError }} />
      ) : null}

      {o ? (
        <>
          <Button
            label={due + o.stats.queue.new > 0 ? t.review : t.nothingToReview}
            fullWidth
            showArrow
            disabled={due + o.stats.queue.new === 0}
            onPress={() => router.push(flashcardRoutes.review())}
            testID="flashcards-review"
          />

          <SectionTitle>{t.statsTitle}</SectionTitle>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <StatisticCard label={t.statsDue} value={String(due)} />
            </View>
            <View style={styles.stat}>
              <StatisticCard label={t.statsNew} value={String(o.stats.queue.new)} />
            </View>
            <View style={styles.stat}>
              <StatisticCard label={t.statsLearning} value={String(o.stats.items.learning)} />
            </View>
            <View style={styles.stat}>
              <StatisticCard
                label={t.statsRetention}
                value={o.stats.trueRetention30d === null ? undefined : `${Math.round(o.stats.trueRetention30d * 100)}%`}
                emptyValueLabel={t.statsNoData}
              />
            </View>
          </View>

          {o.proposals.length > 0 ? (
            <>
              <SectionTitle>{t.proposals}</SectionTitle>
              {o.proposals.map((card) => (
                <View key={card.id} style={styles.card}>
                  <Text style={styles.cardTitle}>{card.front}</Text>
                  {card.back ? <Text style={styles.muted}>{card.back}</Text> : null}
                  <View style={styles.row}>
                    <Button label={t.editTitle} kind="ghost" size="small" onPress={() => router.push(flashcardRoutes.edit(card.id))} />
                    <Button label={t.reject} kind="outline" size="small" disabled={fc.busy !== null} onPress={() => void fc.decide(card.id, false)} />
                    <Button label={t.accept} size="small" disabled={fc.busy !== null} loading={fc.busy === `proposal-${card.id}`} onPress={() => void fc.decide(card.id, true)} />
                  </View>
                </View>
              ))}
            </>
          ) : null}

          <SectionTitle>{t.decks}</SectionTitle>
          {o.decks.length === 0 ? <EmptyState title={t.decksEmpty} /> : null}
          {o.decks.map(({ deck, path, counts, cards }) => (
            <View key={deck.id} style={styles.card}>
              <ListItem
                title={path}
                description={t.deckCounts(counts.new, counts.learning, counts.review)}
                showChevron
                onPress={() => setExpandedDeck((expanded) => expanded === deck.id ? null : deck.id)}
              />
              <View style={styles.row}>
                <Button label={t.reviewDeck} kind="outline" size="small"
                  disabled={counts.new + counts.learning + counts.review === 0}
                  onPress={() => router.push(flashcardRoutes.review(deck.id))} />
              </View>
              {expandedDeck === deck.id && cards.length === 0 ? <Text style={styles.muted}>{t.noCardsInDeck}</Text> : null}
              {expandedDeck === deck.id ? cards.map((card) => (
                <ListItem key={card.id} title={card.front} description={card.status === 'suspended' ? t.statusSuspended : undefined} showChevron onPress={() => router.push(flashcardRoutes.edit(card.id))} />
              )) : null}
            </View>
          ))}
          <View style={styles.row}>
            <Button label={t.newCard} kind="secondary" size="small" onPress={() => router.push(flashcardRoutes.edit())} testID="flashcards-add" />
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle} accessibilityRole="header">
              {t.createDeck}
            </Text>
            <Input label={t.deckName} value={deckName} onChangeText={setDeckName} testID="deck-name" />
            {o.allDecks.length > 0 ? (
              <>
                <Text style={styles.muted}>{t.deckParent}</Text>
                <View style={styles.row}>
                  <Chip label={t.deckNoParent} selected={parentId === null} onPress={() => setParentId(null)} />
                  {o.decks.map(({ deck, path }) => (
                    <Chip key={deck.id} label={path} selected={parentId === deck.id} onPress={() => setParentId(deck.id)} />
                  ))}
                </View>
              </>
            ) : null}
            <Button
              label={t.createDeck}
              size="small"
              disabled={!deckName.trim() || fc.busy !== null}
              loading={fc.busy === 'deck'}
              onPress={() =>
                void fc.createDeck(deckName, parentId).then((ok) => {
                  if (ok) setDeckName('');
                })
              }
            />
          </View>

          <SectionTitle>{t.exportTitle}</SectionTitle>
          <Text style={styles.muted}>{t.exportBody}</Text>
          <View style={styles.row} accessibilityRole="radiogroup">
            {FORMATS.map((f) => (
              <Chip key={f} label={t.exportFormats[f]} selected={format === f} onPress={() => setFormat(f)} />
            ))}
          </View>
          <Button
            label={t.exportRun}
            kind="outline"
            disabled={o.activeCards === 0 || fc.busy !== null}
            loading={fc.busy === 'export'}
            onPress={() => void fc.exportAs(format)}
            testID="flashcards-export"
          />

          <SectionTitle>{t.settingsTitle}</SectionTitle>
          <View style={styles.card}>
            <Input label={t.retention} helperText={t.retentionHelp} value={retention} onChangeText={setRetention} keyboardType="numeric" />
            <Input label={t.dailyNew} value={newLimit} onChangeText={setNewLimit} keyboardType="number-pad" />
            <Input label={t.dailyReview} value={reviewLimit} onChangeText={setReviewLimit} keyboardType="number-pad" />
            {fc.notice ? <Text style={styles.notice}>{fc.notice}</Text> : null}
            <Button
              label={t.settingsSave}
              size="small"
              disabled={fc.busy !== null} loading={fc.busy === 'settings'}
              onPress={() => void fc.saveSettings({ retentionPercent: retention, newLimit, reviewLimit }).then((saved) => {
                if (saved) {
                  setRetention(null);
                  setNewLimit(null);
                  setReviewLimit(null);
                }
              })}
            />
          </View>
        </>
      ) : null}
    </Screen>
  );
}
