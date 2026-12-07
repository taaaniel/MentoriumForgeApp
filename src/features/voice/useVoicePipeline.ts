import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { File } from 'expo-file-system';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

import { detectAnswerCompletion, stripAnswerEndMarker } from '../../domain/services/answerCompletion';
import { ExpoAudioRecorder, VOICE_RECORDING_OPTIONS } from '../../voice/adapters/expoAudioRecorder';
import { SystemSpeechRecognition } from '../../voice/adapters/systemSpeech';
import { ExpoSpeechTextToSpeech } from '../../voice/adapters/expoSpeechTts';
import type { MicrophonePermission, SendUserMessage, SpeechToText, TtsVoice } from '../../voice/types';
import { createVoicePipeline, type VoicePipeline, type VoiceSnapshot } from '../../voice/voicePipeline';

export interface UseVoicePipelineOptions {
  readonly useSystemSpeech?: boolean;
  readonly sendUserMessage: SendUserMessage;
  readonly getSpeechToText: () => Promise<SpeechToText>;
  /** BCP-47 language for STT and TTS (agent.language). */
  readonly language: string;
  /** TTS voice id (agent.voice); null → platform default for `language`. */
  readonly voice?: string | null;
  /** TTS speed, 1 = normal. */
  readonly rate?: number;
  readonly speakReplies?: boolean;
  /**
   * Interview mode: keep transcribed segments as a draft until the answer looks complete
   * (`detectAnswerCompletion` ≠ 'incomplete', e.g. ends with "koniec odpowiedzi"). Default false
   * = send on every release.
   */
  readonly holdUntilComplete?: boolean;
}

export interface VoiceSessionControls extends VoiceSnapshot {
  readonly systemSpeechAvailability?: ReturnType<SystemSpeechRecognition['getAvailability']>;
  pressIn(): void;
  pressOut(): void;
  toggleMute(): void;
  stopSpeaking(): void;
  cancel(): void;
  sendDraft(): void;
  discardDraft(): void;
  clearError(): void;
  /** Installed TTS voices for the session language (best first). */
  listVoices(): Promise<TtsVoice[]>;
  /** Input level in dBFS while recording (poll it for a level meter). */
  getMetering(): number | undefined;
}

function deleteFile(uri: string): void {
  const file = new File(uri);
  if (file.exists) file.delete();
}

async function ensureMicrophonePermission(): Promise<boolean> {
  const current = await getRecordingPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await requestRecordingPermissionsAsync()).granted;
}

/** Holds the latest hook options for the long-lived pipeline closures (updated in an effect). */
class LatestOptions {
  private value: UseVoicePipelineOptions;
  constructor(value: UseVoicePipelineOptions) {
    this.value = value;
  }
  get(): UseVoicePipelineOptions {
    return this.value;
  }
  set(value: UseVoicePipelineOptions): void {
    this.value = value;
  }
}

/**
 * Wires the framework-agnostic {@link VoicePipeline} to expo-audio (push-to-talk recorder,
 * microphone permission, iOS audio session) or system recognition, and expo-speech for playback.
 */
export function useVoicePipeline(options: UseVoicePipelineOptions): VoiceSessionControls {
  const recorder = useAudioRecorder(VOICE_RECORDING_OPTIONS);
  const [parts] = useState(() => {
    const latest = new LatestOptions(options);
    const recorderPort = new ExpoAudioRecorder({ recorder, setAudioModeAsync, deleteFile });
    const tts = new ExpoSpeechTextToSpeech();
    const systemSpeech = options.useSystemSpeech ? new SystemSpeechRecognition() : undefined;
    const pipeline: VoicePipeline = createVoicePipeline({
      recorder: recorderPort,
      systemSpeech,
      tts,
      getSpeechToText: () => latest.get().getSpeechToText(),
      sendUserMessage: (text, opts) => latest.get().sendUserMessage(text, opts),
      settings: { language: options.language, voice: options.voice, rate: options.rate, speakReplies: options.speakReplies },
      ensurePermission: systemSpeech ? () => systemSpeech.ensurePermission() : ensureMicrophonePermission,
      shouldSend: (text) => !latest.get().holdUntilComplete || detectAnswerCompletion(text) !== 'incomplete',
      prepareText: stripAnswerEndMarker,
    });
    return { pipeline, tts, recorderPort, systemSpeech, systemSpeechAvailability: systemSpeech?.getAvailability(), latest };
  });
  const { pipeline, tts, recorderPort, systemSpeech, latest } = parts;
  useEffect(() => {
    latest.set(options);
  });

  const snapshot = useSyncExternalStore(pipeline.subscribe, pipeline.getSnapshot, pipeline.getSnapshot);

  const [initialPermission, setInitialPermission] = useState<MicrophonePermission>('unknown');
  useEffect(() => {
    if (systemSpeech) return;
    let active = true;
    getRecordingPermissionsAsync()
      .then((p) => {
        if (active) setInitialPermission(p.granted ? 'granted' : p.canAskAgain ? 'unknown' : 'denied');
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [systemSpeech]);

  useEffect(() => {
    pipeline.updateSettings({
      language: options.language,
      voice: options.voice,
      rate: options.rate,
      speakReplies: options.speakReplies,
    });
  }, [pipeline, options.language, options.voice, options.rate, options.speakReplies]);

  useEffect(
    () => () => {
      pipeline.dispose();
      if (!systemSpeech) setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
    },
    [pipeline, systemSpeech],
  );

  const listVoices = useCallback(() => tts.listVoices(latest.get().language), [tts, latest]);

  return {
    ...snapshot,
    systemSpeechAvailability: parts.systemSpeechAvailability,
    permission: snapshot.permission === 'unknown' ? initialPermission : snapshot.permission,
    pressIn: () => void pipeline.pressIn(),
    pressOut: () => void pipeline.pressOut(),
    toggleMute: () => void pipeline.toggleMute(),
    stopSpeaking: () => void pipeline.stopSpeaking(),
    cancel: () => void pipeline.cancel(),
    sendDraft: () => void pipeline.sendDraft(),
    discardDraft: () => pipeline.discardDraft(),
    clearError: () => pipeline.clearError(),
    listVoices,
    getMetering: () => recorderPort.getMetering(),
  };
}
