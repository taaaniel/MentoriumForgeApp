import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Text, View } from 'react-native';

import { Button, ErrorMessage, IconButton, Input, Skeleton, useBreakpoint, useTheme } from '@/design-system';
import { ConversationBubble } from '@/design-system/components/organisms/ConversationBubble';
import type { Message } from '@/domain';

import { getChatScreenStyles } from './ChatScreen.styles';
import { appRoutes } from './routes';
import { conversationStrings as t, formatClock } from './strings';
import { Centered, Screen, TopBar, useScreenStyles } from './ui/ScreenLayout';
import { useActiveTimer } from './useActiveTimer';
import { useConversation } from './useConversation';
import { VoicePanel } from './VoicePanel';

/**
 * `/conversation/[id]` — text chat. Layout from Figma Voice session (4:23623):
 * top bar (back · agent name · status line), transcript of ConversationBubbles
 * (4:23045), bottom control panel with "Wstrzymaj" / "Zakończ sesję"; voice mode
 * swaps the composer for VoicePanel (push-to-talk).
 * Text composer, comment panel and "Kontekst" action: pending design.
 */
export function ChatScreen({ conversationId }: { readonly conversationId: string }) {
  const theme = useTheme();
  const compact = useBreakpoint() === 'compact';
  const styles = getChatScreenStyles(theme);
  const layout = useScreenStyles();
  const chat = useConversation(conversationId);
  const ready = chat.state.status === 'ready' ? chat.state : null;
  const isActive = ready?.conversation.status === 'active';
  const timer = useActiveTimer(ready?.conversation.durationSec ?? 0, Boolean(isActive));
  const [draft, setDraft] = useState('');
  const [voiceMode, setVoiceMode] = useState(false);
  const [commentFor, setCommentFor] = useState<Message | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const { reset } = timer;

  // Start the counter from the stored active time once the conversation loads.
  const loadedFor = useRef<string | null>(null);
  useEffect(() => {
    if (ready && loadedFor.current !== ready.conversation.id) {
      loadedFor.current = ready.conversation.id;
      reset(ready.conversation.durationSec);
    }
  }, [ready, reset]);

  // Persist active time when pausing / leaving.
  const seconds = useRef(timer.seconds);
  useEffect(() => {
    seconds.current = timer.seconds;
  }, [timer.seconds]);
  const { saveActiveTime } = chat;
  useEffect(() => {
    if (timer.paused) void saveActiveTime(seconds.current);
  }, [timer.paused, saveActiveTime]);
  useEffect(() => () => void saveActiveTime(seconds.current), [saveActiveTime]);

  const data = useMemo(() => [...chat.messages].filter((m) => m.role !== 'system').reverse(), [chat.messages]);
  const agentName = ready?.agent?.name ?? '';

  const goBack = () => (router.canGoBack() ? router.back() : router.replace(appRoutes.agents()));

  const send = async () => {
    const text = draft;
    if (!text.trim()) return;
    setDraft('');
    const stored = await chat.send(text);
    if (!stored) setDraft(text);
  };

  const confirmEnd = () => {
    Alert.alert(t.endConfirmTitle, t.endConfirmMessage, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.endConfirm,
        style: 'destructive',
        onPress: async () => {
          if (await chat.end(timer.seconds)) router.replace(appRoutes.feedback(conversationId));
        },
      },
    ]);
  };

  const openComment = (message: Message) => {
    setCommentFor(message);
    setCommentDraft(message.userComment ?? '');
  };

  const saveComment = async (value: string | null) => {
    if (!commentFor) return;
    await chat.setComment(commentFor.id, value);
    setCommentFor(null);
  };

  if (chat.state.status === 'loading') {
    return (
      <Screen scroll={false} header={<TopBar title={t.loading} onBack={goBack} backLabel={t.back} showBackLabel />}>
        <Centered>
          <Skeleton label={t.loading} fullWidth />
        </Centered>
      </Screen>
    );
  }
  if (chat.state.status === 'error') {
    return (
      <Screen scroll={false}>
        <Centered>
          <ErrorMessage title={t.loadErrorTitle} description={chat.state.message} action={{ label: t.startRetry, onPress: () => void chat.reload() }} />
          <Button label={t.back} kind="ghost" onPress={goBack} />
        </Centered>
      </Screen>
    );
  }

  const conversation = chat.state.conversation;
  const status = !isActive
    ? t.sessionEnded
    : timer.paused
      ? t.sessionPaused(formatClock(timer.seconds))
      : t.sessionActive(formatClock(timer.seconds));

  const header = (
    <TopBar
      title={agentName || conversation.title}
      subtitle={status}
      onBack={goBack}
      backLabel={t.back}
      showBackLabel
      trailing={
        <Button
          label={t.context}
          kind="ghost"
          size="small"
          showArrow={false}
          accessibilityHint={t.contextHint}
          onPress={() => router.push(appRoutes.context(conversation.agentId, conversation.id))}
        />
      }
    />
  );

  const sessionActions = (
    <View style={styles.split}>
      <View style={styles.splitItem}>
        <Button label={timer.paused ? t.resume : t.pause} kind="secondary" fullWidth showArrow={false} onPress={timer.togglePause} />
      </View>
      <View style={styles.splitItem}>
        <Button label={t.endSession} kind="outline" fullWidth showArrow={false} onPress={confirmEnd} testID="chat-end" />
      </View>
    </View>
  );

  const footer = !isActive ? (
    <View style={styles.panel}>
      <Button label={t.showFeedback} fullWidth onPress={() => router.replace(appRoutes.feedback(conversationId))} />
    </View>
  ) : commentFor ? (
    <View style={styles.panel}>
      <Text style={styles.panelTitle}>{t.commentTitle}</Text>
      <Input label={t.commentLabel} value={commentDraft} onChangeText={setCommentDraft} multiline autoFocus />
      <View style={styles.row}>
        <Button label={t.cancel} kind="ghost" size="small" onPress={() => setCommentFor(null)} />
        {commentFor.userComment ? (
          <Button label={t.commentRemove} kind="outline" size="small" onPress={() => void saveComment(null)} />
        ) : null}
        <Button label={t.commentSave} size="small" disabled={!commentDraft.trim()} onPress={() => void saveComment(commentDraft)} />
      </View>
    </View>
  ) : voiceMode && ready?.agent ? (
    <View style={styles.panel}>
      <VoicePanel
        conversationId={conversationId}
        agent={ready.agent}
        onTurnSettled={() => void chat.reloadMessages().catch(() => undefined)}
        onUseText={() => setVoiceMode(false)}
      />
      {sessionActions}
    </View>
  ) : (
    <View style={styles.panel}>
      {chat.actionError ? (
        <ErrorMessage title={t.sendErrorTitle} description={chat.actionError} action={{ label: t.cancel, kind: 'ghost', onPress: chat.dismissError }} />
      ) : null}
      <Input
        label={t.composerLabel}
        placeholder={t.composerPlaceholder}
        value={draft}
        onChangeText={setDraft}
        multiline
        testID="chat-composer"
      />
      <View style={styles.composerActions}>
        {ready?.agent ? (
          <IconButton
            icon="mic"
            kind="outline"
            accessibilityLabel={t.modeVoice}
            accessibilityHint={t.modeVoiceHint}
            disabled={chat.busy}
            onPress={() => setVoiceMode(true)}
            testID="chat-mode-toggle"
          />
        ) : null}
        {chat.busy ? (
          <Button label={t.cancelReply} kind="outline" size="small" onPress={chat.cancel} />
        ) : (
          <Button label={t.send} size="small" showArrow={false} disabled={!draft.trim()} onPress={() => void send()} testID="chat-send" />
        )}
      </View>
      {sessionActions}
    </View>
  );

  return (
    <Screen scroll={false} header={header} footer={footer} edges={compact ? ['top', 'left', 'right'] : undefined}>
      <FlatList
        inverted
        style={styles.list}
        contentContainerStyle={styles.listContent}
        data={data}
        keyExtractor={(m) => m.id}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Text style={layout.muted}>{t.emptyTranscript}</Text>}
        renderItem={({ item }) => (
          <ConversationBubble
            speaker={item.role === 'user' ? 'learner' : 'agent'}
            speakerName={item.role === 'user' ? t.you : agentName}
            message={item.content}
            status={item.status}
            errorText={item.error}
            comment={item.userComment}
            onRetry={isActive && !voiceMode && item.role === 'assistant' && !chat.busy ? () => void chat.retry(item.id) : undefined}
            onLongPress={isActive && !item.id.startsWith('local-') ? () => openComment(item) : undefined}
            testID={`message-${item.id}`}
          />
        )}
      />
    </Screen>
  );
}
