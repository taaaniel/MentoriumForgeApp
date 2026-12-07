import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';

import { Button, ErrorMessage, IconButton, useTheme } from '@/design-system';
import type { Agent } from '@/domain';

import { useVoiceSession, type VoicePhase } from '../voice';
import { appRoutes } from './routes';
import { conversationStrings as t } from './strings';
import { usePushToTalk } from './usePushToTalk';
import { getVoicePanelStyles } from './VoicePanel.styles';

export function phaseLabel(phase: VoicePhase, muted: boolean): string {
  switch (phase) {
    case 'recording':
      return t.voiceRecording;
    case 'transcribing':
      return t.voiceTranscribing;
    case 'thinking':
      return t.voiceThinking;
    case 'speaking':
      return t.voiceSpeaking;
    case 'error':
      return t.voiceErrorTitle;
    case 'muted':
      return t.voiceMuted;
    default:
      return muted ? t.voiceMuted : t.voiceIdle;
  }
}

export interface VoicePanelProps {
  readonly conversationId: string;
  readonly onTurnSettled: () => void;
  readonly onUseText: () => void;
  readonly agent: Pick<Agent, 'providerId' | 'language' | 'voice'>;
}

/** Voice controls of the chat screen (Figma Voice session 4:23623). Transcript goes through the normal message list. */
export function VoicePanel(props: VoicePanelProps) {
  const [useProviderSpeech, setUseProviderSpeech] = useState(false);
  return (
    <VoiceControls
      key={useProviderSpeech ? 'provider' : 'system'}
      {...props}
      useProviderSpeech={useProviderSpeech}
      onUseProvider={() => setUseProviderSpeech(true)}
    />
  );
}

interface VoiceControlsProps extends VoicePanelProps {
  readonly useProviderSpeech: boolean;
  readonly onUseProvider: () => void;
}

function VoiceControls({ conversationId, agent, onTurnSettled, onUseText, useProviderSpeech, onUseProvider }: VoiceControlsProps) {
  const theme = useTheme();
  const styles = getVoicePanelStyles(theme);
  const voice = useVoiceSession({ conversationId, agent, onTurnSettled, useProviderSpeech });
  const ptt = usePushToTalk(voice);
  const busy = voice.phase === 'transcribing' || voice.phase === 'thinking';
  const denied = voice.permission === 'denied' || voice.error?.code === 'permission_denied';
  const notConfigured = voice.error?.aiCode === 'not_configured';

  const availability = voice.systemSpeechAvailability;
  if (availability === 'missing-module' || availability === 'unavailable') {
    return (
      <View style={styles.center}>
        <ErrorMessage
          title={t.voiceUnavailableTitle}
          description={availability === 'missing-module' ? t.voiceMissingModule : t.voiceServiceUnavailable}
          action={{ label: t.voiceUseText, onPress: onUseText }}
        />
        <Text style={styles.hint}>{t.voiceProviderNotice}</Text>
        <Button label={t.voiceUseProvider} kind="outline" onPress={onUseProvider} />
      </View>
    );
  }

  return (
    <View style={styles.center}>
      {denied ? (
        <ErrorMessage
          blocking
          title={t.voiceDeniedTitle}
          description={t.voiceDeniedBody}
          action={{ label: t.voiceOpenSettings, onPress: () => void Linking.openSettings() }}
        />
      ) : voice.error ? (
        <ErrorMessage
          title={t.voiceErrorTitle}
          description={notConfigured ? `${voice.error.message} ${t.voiceNotConfiguredHint}` : voice.error.message}
          action={
            notConfigured
              ? { label: t.openProviderSettings, onPress: () => router.push(appRoutes.providerSettings()) }
              : { label: t.voiceDismiss, kind: 'ghost', onPress: voice.clearError }
          }
        />
      ) : null}

      <View style={styles.voiceRow}>
        <View style={styles.voiceStatus}>
          <Text style={styles.phase} accessibilityLiveRegion="polite" testID="voice-phase">
            {phaseLabel(voice.phase, voice.muted)}
          </Text>
          {voice.phase === 'idle' ? <Text style={styles.instructions}>{t.voiceShortHint}</Text> : null}
        </View>
        <Button label={t.modeText} kind="ghost" size="small" showArrow={false} accessibilityHint={t.modeTextHint} onPress={onUseText} />
        <IconButton
          icon="mic"
          kind="primary"
          accessibilityLabel={t.voicePushToTalk}
          accessibilityHint={t.voicePushToTalkHint}
          disabled={voice.muted || busy}
          onPressIn={ptt.onPressIn}
          onPressOut={ptt.onPressOut}
          testID="voice-ptt"
        />
      </View>
      {useProviderSpeech ? <Text style={styles.hint}>{t.voiceProviderNotice}</Text> : null}
      {voice.draft ? <Text style={styles.draft}>{voice.draft}</Text> : null}
      {voice.draft ? (
        <View style={styles.controls}>
          <Button label={t.voiceDiscardDraft} kind="ghost" size="small" onPress={voice.discardDraft} />
          <Button label={t.voiceSendDraft} size="small" onPress={voice.sendDraft} />
        </View>
      ) : null}

      <View style={styles.controls}>
        <Button
          label={voice.muted ? t.voiceUnmute : t.voiceMute}
          kind="secondary"
          size="small"
          showArrow={false}
          onPress={voice.toggleMute}
          testID="voice-mute"
        />
        {voice.phase === 'speaking' ? (
          <Button label={t.voiceStopSpeaking} kind="outline" size="small" onPress={voice.stopSpeaking} testID="voice-stop-speaking" />
        ) : null}
        {voice.phase !== 'idle' && voice.phase !== 'muted' && voice.phase !== 'error' ? (
          <Button label={t.voiceCancel} kind="ghost" size="small" onPress={voice.cancel} testID="voice-cancel" />
        ) : null}
      </View>
    </View>
  );
}
