import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';

import { Button, Chip, ErrorMessage, Input, Skeleton, useTheme } from '@/design-system';
import { FeedbackItem } from '@/design-system/components/organisms/FeedbackItem';
import type { SessionAnalysis } from '@/domain';

import { appRoutes } from '../conversation/routes';
import { formatClock } from '../conversation/strings';
import { Centered, PageHeader, Screen, SectionTitle, useScreenStyles } from '../conversation/ui/ScreenLayout';
import { FeedbackEditor } from './FeedbackEditor';
import { feedbackStrings as t } from './strings';
import { buildSuggestions, pendingCount, splitList } from './suggestions';
import { useFeedback } from './useFeedback';

function Bullets({ items }: { readonly items: readonly string[] }) {
  const styles = useScreenStyles();
  return (
    <View style={styles.stackTight}>
      {items.map((item) => (
        <Text key={item} style={styles.bullet}>
          {`• ${item}`}
        </Text>
      ))}
    </View>
  );
}

/**
 * `/feedback/[conversationId]` — Figma Session feedback (4:23676) for the
 * header + FeedbackItem stack + primary/outline actions; FeedbackItem 4:23008.
 * Edit mode, next-lesson editing, forced topics, comment and export: pending design.
 */
export function FeedbackScreen({ conversationId }: { readonly conversationId: string }) {
  const theme = useTheme();
  const styles = useScreenStyles();
  const fb = useFeedback(conversationId);
  const [showOriginal, setShowOriginal] = useState(false);
  const [editing, setEditing] = useState(false);
  const [planEditing, setPlanEditing] = useState(false);
  const [plan, setPlan] = useState({ focus: '', topics: '', notes: '' });
  const [force, setForce] = useState('');
  const [cardsNotice, setCardsNotice] = useState<string | null>(null);
  const [comment, setComment] = useState<string | null>(null);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace(appRoutes.learn()));
  const eyebrow = [fb.agent?.name, fb.conversation ? formatClock(fb.conversation.durationSec) : null].filter(Boolean).join('  /  ');

  const header = <PageHeader eyebrow={eyebrow} title={t.title} subtitle={t.subtitle} />;

  if (fb.phase.kind === 'loading') {
    return (
      <Screen>
        {header}
        <Skeleton label={t.loading} fullWidth />
      </Screen>
    );
  }
  if (fb.phase.kind === 'analyzing') {
    return (
      <Screen scroll={false}>
        <Centered>
          <ActivityIndicator color={theme.colors.action.accent} accessibilityLabel={t.analyzingTitle} />
          <Text style={styles.title} accessibilityRole="header">
            {t.analyzingTitle}
          </Text>
          <Text style={styles.muted}>{t.analyzingBody}</Text>
          <Button label={t.cancelAnalysis} kind="outline" onPress={fb.cancelAnalysis} />
        </Centered>
      </Screen>
    );
  }
  if (fb.phase.kind !== 'ready') {
    const phase = fb.phase;
    return (
      <Screen>
        {header}
        {phase.kind === 'failed' ? (
          <ErrorMessage
            title={phase.failure.code === 'empty_conversation' ? t.emptyTitle : t.failedTitle}
            description={[phase.failure.message, ...phase.failure.problems.slice(0, 3), t.failedHint].join('\n')}
            action={phase.failure.code === 'empty_conversation' ? undefined : { label: t.retryAnalysis, onPress: () => void fb.analyze() }}
          />
        ) : null}
        {phase.kind === 'not_ended' ? (
          <ErrorMessage
            title={t.notEndedTitle}
            description={t.notEndedBody}
            action={{ label: t.openChat, onPress: () => router.replace(appRoutes.conversation(conversationId)) }}
          />
        ) : null}
        {phase.kind === 'error' ? (
          <ErrorMessage title={t.loadErrorTitle} description={phase.message} action={{ label: t.retryAnalysis, onPress: () => void fb.reload() }} />
        ) : null}
        <Button label={t.back} kind="ghost" onPress={goBack} />
      </Screen>
    );
  }

  const { feedback, effective, lessonPlan } = fb.phase.view;
  const hasEdits = feedback.edited !== null;
  const analysis: SessionAnalysis = showOriginal ? feedback.original : effective;
  const provenance = showOriginal || !hasEdits ? 'ai' : 'user';
  const suggestions = buildSuggestions(feedback);
  const pending = pendingCount(feedback);
  const details = Object.entries(analysis.scores.details);
  const commentValue = comment ?? feedback.userComment ?? '';

  const startPlanEdit = () => {
    setPlan({ focus: effective.nextLesson.focus, topics: effective.nextLesson.topics.join(', '), notes: effective.nextLesson.notes });
    setPlanEditing(true);
  };

  const finishWithoutChanges = () => {
    if (pending === 0) {
      router.replace(appRoutes.learn());
      return;
    }
    Alert.alert(t.finishConfirmTitle, t.finishConfirmBody, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.reject,
        style: 'destructive',
        onPress: async () => {
          if (await fb.decideAll('rejected')) router.replace(appRoutes.learn());
        },
      },
    ]);
  };

  return (
    <Screen>
      {header}
      {fb.actionError ? (
        <ErrorMessage title={t.actionErrorTitle} description={fb.actionError} action={{ label: t.dismiss, kind: 'ghost', onPress: fb.dismissError }} />
      ) : null}

      {hasEdits && !editing ? (
        <View style={styles.row} accessibilityRole="radiogroup">
          <Chip label={t.versionUser} selected={!showOriginal} onPress={() => setShowOriginal(false)} />
          <Chip label={t.versionAi} selected={showOriginal} onPress={() => setShowOriginal(true)} />
        </View>
      ) : null}

      {editing ? (
        <FeedbackEditor
          analysis={effective}
          saving={fb.busy === 'edit'}
          onCancel={() => setEditing(false)}
          onSave={async (edited) => {
            if (await fb.saveEdits(edited)) {
              setEditing(false);
              setShowOriginal(false);
            }
          }}
        />
      ) : (
        <>
          <View style={styles.row}>
            <Button label={t.edit} kind="outline" size="small" onPress={() => setEditing(true)} />
            {hasEdits ? <Button label={t.revert} kind="ghost" size="small" onPress={() => void fb.revertEdits()} loading={fb.busy === 'revert'} /> : null}
          </View>
          <FeedbackItem eyebrow={t.summary} title={t.score(analysis.scores.overall)} description={analysis.summary} provenance={provenance}>
            {details.length > 0 ? <Text style={styles.caption}>{details.map(([k, v]) => `${k}: ${v}`).join(' · ')}</Text> : null}
          </FeedbackItem>
          {analysis.strengths.length > 0 ? (
            <FeedbackItem eyebrow={t.strengths} title={t.strengths}>
              <Bullets items={analysis.strengths} />
            </FeedbackItem>
          ) : null}
          {analysis.mistakes.length > 0 ? <SectionTitle>{t.mistakes}</SectionTitle> : null}
          {analysis.mistakes.map((m, i) => (
            <FeedbackItem
              key={`${m.original}-${i}`}
              eyebrow={m.topic ? `${t.mistake} · ${m.topic}` : t.mistake}
              title={m.correction}
              description={m.explanation || undefined}
              provenance={provenance}
            >
              <Text style={styles.muted}>{`${t.original}: ${m.original}`}</Text>
            </FeedbackItem>
          ))}
          {analysis.mistakes.length > 0 ? (
            <>
              <Button
                label={t.createMistakeCards}
                kind="outline"
                disabled={fb.busy === 'cards'}
                onPress={async () => {
                  const r = await fb.createMistakeCards();
                  if (r) setCardsNotice(t.mistakeCardsDone(r.created, r.skipped));
                }}
                testID="feedback-mistake-cards"
              />
              {cardsNotice ? <Text style={styles.muted}>{cardsNotice}</Text> : null}
            </>
          ) : null}
          {analysis.knowledgeGaps.length > 0 ? (
            <FeedbackItem eyebrow={t.knowledgeGaps} title={t.knowledgeGaps}>
              <Bullets items={analysis.knowledgeGaps} />
            </FeedbackItem>
          ) : null}
          {analysis.recommendations.length > 0 ? (
            <FeedbackItem eyebrow={t.recommendations} title={t.recommendations}>
              <Bullets items={analysis.recommendations} />
            </FeedbackItem>
          ) : null}
        </>
      )}

      <SectionTitle>{t.suggestions}</SectionTitle>
      <Text style={styles.muted}>{t.suggestionsHint}</Text>
      {suggestions.length === 0 ? <Text style={styles.muted}>{t.noSuggestions}</Text> : null}
      {suggestions.map((s) => (
        <FeedbackItem
          key={s.key}
          eyebrow={s.eyebrow}
          title={s.title}
          description={s.description}
          provenance={s.edited ? 'user' : 'ai'}
          decision={s.decision}
          busy={fb.busy === s.key}
          onAccept={() => void fb.decide(s.key, 'accepted')}
          onReject={() => void fb.decide(s.key, 'rejected')}
          testID={`suggestion-${s.key}`}
        />
      ))}

      <SectionTitle>{t.nextLesson}</SectionTitle>
      {planEditing ? (
        <View style={styles.stack}>
          <Input label={t.focus} value={plan.focus} onChangeText={(focus) => setPlan((p) => ({ ...p, focus }))} />
          <Input label={t.topics} value={plan.topics} onChangeText={(topics) => setPlan((p) => ({ ...p, topics }))} multiline />
          <Input label={t.notes} value={plan.notes} onChangeText={(notes) => setPlan((p) => ({ ...p, notes }))} multiline />
          <View style={styles.row}>
            <Button
              label={t.savePlan}
              loading={fb.busy === 'plan'}
              onPress={async () => {
                if (await fb.editNextLesson({ focus: plan.focus, topics: splitList(plan.topics), notes: plan.notes })) setPlanEditing(false);
              }}
            />
            <Button label={t.cancel} kind="outline" onPress={() => setPlanEditing(false)} />
          </View>
        </View>
      ) : (
        <FeedbackItem eyebrow={t.nextLesson} title={effective.nextLesson.focus} description={effective.nextLesson.notes || undefined}>
          {effective.nextLesson.topics.length > 0 ? <Bullets items={effective.nextLesson.topics} /> : null}
          {lessonPlan && lessonPlan.forcedTopics.length > 0 ? (
            <Text style={styles.caption}>{`${t.forcedTopics}: ${lessonPlan.forcedTopics.join(', ')}`}</Text>
          ) : null}
          <View style={styles.row}>
            <Button label={t.editPlan} kind="outline" size="small" onPress={startPlanEdit} />
          </View>
        </FeedbackItem>
      )}
      <Input label={t.forceLabel} value={force} onChangeText={setForce} />
      <View style={styles.row}>
        <Button
          label={t.force}
          kind="secondary"
          size="small"
          disabled={splitList(force).length === 0}
          loading={fb.busy === 'force'}
          onPress={async () => {
            if (await fb.forceTopics(splitList(force))) setForce('');
          }}
        />
      </View>

      <SectionTitle>{t.comment}</SectionTitle>
      <Input label={t.comment} value={commentValue} onChangeText={setComment} multiline />
      <View style={styles.row}>
        <Button
          label={t.saveComment}
          kind="outline"
          size="small"
          disabled={comment === null}
          loading={fb.busy === 'comment'}
          onPress={async () => {
            if (await fb.setComment(commentValue)) setComment(null);
          }}
        />
        <Button label={t.export} kind="ghost" size="small" loading={fb.busy === 'export'} onPress={() => void fb.exportMarkdown()} />
      </View>

      <View style={styles.stack}>
        {pending > 0 ? (
          <Button label={t.acceptAll} showArrow fullWidth loading={fb.busy === 'all'} onPress={() => void fb.decideAll('accepted')} />
        ) : (
          <Button label={t.finish} fullWidth onPress={() => router.replace(appRoutes.learn())} />
        )}
        {pending > 0 ? <Button label={t.finishWithout} kind="outline" fullWidth onPress={finishWithoutChanges} /> : null}
      </View>
    </Screen>
  );
}
