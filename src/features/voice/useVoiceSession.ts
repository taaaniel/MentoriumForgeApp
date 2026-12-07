import { useCallback } from 'react';

import { AiError } from '../../ai/types';
import { createOpenAiTranscription } from '../../ai/stt';
import { useAppServices } from '../../app-services';
import type { Agent } from '../../domain/types';
import { selectSttConfig } from '../../voice/sttSelection';
import type { SendUserMessage, SpeechToText } from '../../voice/types';
import { useVoicePipeline, type VoiceSessionControls } from './useVoicePipeline';

export interface UseVoiceSessionOptions {
  readonly conversationId: string;
  readonly agent: Pick<Agent, 'providerId' | 'language' | 'voice'>;
  readonly useProviderSpeech?: boolean;
  readonly onTurnSettled?: () => void;
  readonly rate?: number;
  readonly speakReplies?: boolean;
  readonly holdUntilComplete?: boolean;
  /** Explicit STT provider/model (until the domain stores one — see src/voice/README.md). */
  readonly stt?: { readonly providerId: string; readonly sttModel: string } | null;
}

/**
 * Voice conversation for an active conversation: push-to-talk → STT → `conversations.sendUserMessage`
 * (messages are persisted by the domain service) → TTS of the reply in `agent.language` / `agent.voice`.
 */
export function useVoiceSession({ conversationId, agent, useProviderSpeech, onTurnSettled, rate, speakReplies, holdUntilComplete, stt }: UseVoiceSessionOptions): VoiceSessionControls {
  const services = useAppServices();
  const { conversations, repos, keyVault, notifyDataChanged } = services;
  const sttProviderId = stt?.providerId;
  const sttModel = stt?.sttModel;
  const agentProviderId = agent.providerId;

  const sendUserMessage = useCallback<SendUserMessage>(
    async (text, { signal }) => {
      try {
        const turn = await conversations.sendUserMessage(conversationId, text, { signal });
        const status = turn.assistantMessage.status;
        return {
          userMessageId: turn.userMessage?.id,
          assistantMessageId: turn.assistantMessage.id,
          assistantText: turn.assistantMessage.content,
          status: status === 'complete' || status === 'cancelled' ? status : 'failed',
          error: turn.assistantMessage.error,
        };
      } finally {
        notifyDataChanged();
        onTurnSettled?.();
      }
    },
    [conversations, conversationId, notifyDataChanged, onTurnSettled],
  );

  const getSpeechToText = useCallback(async (): Promise<SpeechToText> => {
    const providers = await repos.providers.list();
    const override = sttProviderId && sttModel ? { providerId: sttProviderId, sttModel } : null;
    const config = selectSttConfig({ providerId: agentProviderId }, providers, override);
    if (!config) {
      throw new AiError(
        'not_configured',
        'Brak dostawcy rozpoznawania mowy. Dodaj dostawcę OpenAI lub serwer zgodny z OpenAI (np. Groq, lokalny Whisper) w Ustawieniach → Dostawcy AI.',
      );
    }
    return createOpenAiTranscription(config, { fetch: (input, init) => fetch(input, init), keyVault });
  }, [repos, keyVault, agentProviderId, sttProviderId, sttModel]);

  return useVoicePipeline({
    useSystemSpeech: !useProviderSpeech && !(sttProviderId && sttModel),
    sendUserMessage,
    getSpeechToText,
    language: agent.language,
    voice: agent.voice,
    rate,
    speakReplies,
    holdUntilComplete,
  });
}
