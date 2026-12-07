import { redactSecrets } from '../ai/errors';
import { AiError } from '../ai/types';
import type {
  AudioRecorderPort,
  MicrophonePermission,
  RecordedAudio,
  SendUserMessage,
  SpeechToText,
  SystemSpeechInput,
  TextToSpeech,
} from './types';

/**
 * Push-to-talk voice pipeline: record → Speech-to-Text → LLM (injected `sendUserMessage`) → TTS.
 *
 *   idle/muted ──pressIn──▶ recording ──pressOut──▶ transcribing ──▶ thinking ──▶ speaking ──▶ idle/muted
 *        ▲                      │                        │              │            │
 *        └──────── cancel() / errors (→ error) / pressIn while speaking (barge-in → recording) ┘
 *
 * Framework-agnostic: no React, Expo or fetch. All I/O goes through injected ports, so the
 * whole machine is unit-tested with fakes. Each operation carries a generation number; a
 * cancel/new turn bumps it so late results from an aborted stage are ignored.
 */

export type VoicePhase = 'idle' | 'muted' | 'recording' | 'transcribing' | 'thinking' | 'speaking' | 'error';

export type VoiceErrorCode =
  | 'permission_denied'
  | 'recording_failed'
  | 'too_short'
  | 'stt_failed'
  | 'no_speech'
  | 'llm_failed'
  | 'tts_failed';

export interface VoiceError {
  readonly code: VoiceErrorCode;
  /** Polish, user-facing, secrets redacted. */
  readonly message: string;
  /** AiError code of the underlying failure, when there is one. */
  readonly aiCode?: AiError['code'];
}

export interface TranscriptEntry {
  readonly id: string;
  readonly role: 'user' | 'assistant';
  readonly text: string;
  readonly status: 'complete' | 'failed' | 'cancelled';
  readonly messageId?: string;
  readonly error?: string;
}

export interface VoiceSnapshot {
  readonly phase: VoicePhase;
  readonly muted: boolean;
  readonly permission: MicrophonePermission;
  readonly error: VoiceError | null;
  /** Transcribed speech held back because `shouldSend` judged it incomplete. */
  readonly draft: string | null;
  readonly transcript: readonly TranscriptEntry[];
}

export interface VoiceSettings {
  /** BCP-47, e.g. 'en-US'. */
  readonly language: string;
  readonly voice?: string | null;
  readonly rate?: number;
  /** Speak assistant replies (default true). */
  readonly speakReplies?: boolean;
}

export interface VoicePipelineDeps {
  readonly recorder: AudioRecorderPort;
  readonly systemSpeech?: SystemSpeechInput;
  /** Resolved lazily per turn so a misconfigured STT provider surfaces as a voice error. */
  readonly getSpeechToText: () => Promise<SpeechToText>;
  readonly tts: TextToSpeech;
  readonly sendUserMessage: SendUserMessage;
  readonly settings: VoiceSettings;
  /** Asked before every recording; return true when the microphone may be used. */
  readonly ensurePermission?: () => Promise<boolean>;
  /** Recordings shorter than this are treated as accidental taps (default 400 ms). */
  readonly minRecordingMs?: number;
  /** Return false to keep the transcript as a draft and wait for more speech (default: always send). */
  readonly shouldSend?: (text: string) => boolean;
  /** Final text transformation before sending (e.g. strip "koniec odpowiedzi"). */
  readonly prepareText?: (text: string) => string;
  readonly createId?: () => string;
}

export interface VoicePipeline {
  getSnapshot(): VoiceSnapshot;
  subscribe(listener: () => void): () => void;
  /** Push-to-talk press. While speaking it interrupts TTS (barge-in) and starts recording. */
  pressIn(): Promise<void>;
  /** Push-to-talk release: resolves once released; STT → LLM → TTS continue in the background (observe the snapshot). */
  pressOut(): Promise<void>;
  /** Cancels whatever is running (recording, STT, LLM, TTS) and returns to idle/muted. */
  cancel(): Promise<void>;
  stopSpeaking(): Promise<void>;
  setMuted(muted: boolean): Promise<void>;
  toggleMute(): Promise<void>;
  /** Sends the held draft now (turn runs in the background). */
  sendDraft(): Promise<void>;
  discardDraft(): void;
  clearError(): void;
  updateSettings(settings: Partial<VoiceSettings>): void;
  dispose(): void;
}

const MESSAGES: Record<VoiceErrorCode, string> = {
  permission_denied: 'Brak dostępu do mikrofonu. Zezwól aplikacji na użycie mikrofonu w ustawieniach systemu.',
  recording_failed: 'Nie udało się nagrać wypowiedzi. Spróbuj ponownie.',
  too_short: 'Przytrzymaj przycisk podczas mówienia.',
  stt_failed: 'Nie udało się rozpoznać mowy.',
  no_speech: 'Nie usłyszałem żadnych słów. Spróbuj ponownie, mówiąc bliżej mikrofonu.',
  llm_failed: 'Nie udało się uzyskać odpowiedzi mentora.',
  tts_failed: 'Nie udało się odczytać odpowiedzi na głos.',
};

function toVoiceError(code: VoiceErrorCode, error?: unknown): VoiceError {
  if (error instanceof AiError) {
    return { code, message: redactSecrets(error.message), aiCode: error.code };
  }
  if (error instanceof Error && error.message && code !== 'recording_failed' && code !== 'tts_failed') {
    return { code, message: redactSecrets(error.message) };
  }
  return { code, message: MESSAGES[code] };
}

function isCancellation(error: unknown): boolean {
  return (
    (error instanceof AiError && error.code === 'cancelled') ||
    (error instanceof Error && error.name === 'AbortError')
  );
}

let idCounter = 0;
const defaultId = (): string => `voice-${Date.now().toString(36)}-${(idCounter++).toString(36)}`;

export function createVoicePipeline(deps: VoicePipelineDeps): VoicePipeline {
  const createId = deps.createId ?? defaultId;
  const capture = deps.systemSpeech ?? deps.recorder;
  const minRecordingMs = deps.minRecordingMs ?? 400;
  let settings: VoiceSettings = deps.settings;

  let snapshot: VoiceSnapshot = {
    phase: 'idle',
    muted: false,
    permission: 'unknown',
    error: null,
    draft: null,
    transcript: [],
  };
  const listeners = new Set<() => void>();
  let disposed = false;

  /** Bumped by cancel / mute / barge-in: stale async continuations check it and bail out. */
  let generation = 0;
  let abortController: AbortController | null = null;
  /** Active push-to-talk press: `started` once the recorder runs, `held` until pressOut. */
  let press: { gen: number; held: boolean; started: boolean } | null = null;
  let resolveSpeaking: (() => void) | null = null;

  function set(patch: Partial<VoiceSnapshot>): void {
    if (disposed) return;
    snapshot = { ...snapshot, ...patch };
    listeners.forEach((l) => l());
  }

  const restPhase = (): VoicePhase => (snapshot.muted ? 'muted' : 'idle');

  function fail(code: VoiceErrorCode, error?: unknown): void {
    set({ phase: 'error', error: toVoiceError(code, error) });
  }

  function addEntry(entry: Omit<TranscriptEntry, 'id'>): void {
    set({ transcript: [...snapshot.transcript, { id: createId(), ...entry }] });
  }

  /** Invalidates in-flight work and stops every active stage. */
  async function interrupt(): Promise<void> {
    generation++;
    abortController?.abort();
    abortController = null;
    const wasRecording = press?.started ?? false;
    const cancelSystemSpeech = deps.systemSpeech && (press !== null || snapshot.phase === 'transcribing');
    press = null;
    const speaking = resolveSpeaking;
    resolveSpeaking = null;
    speaking?.();
    await Promise.all([wasRecording || cancelSystemSpeech ? capture.cancel() : Promise.resolve(), deps.tts.stop().catch(() => undefined)]);
  }

  function speak(text: string, gen: number): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      resolveSpeaking = resolve;
      deps.tts.speak(text, {
        language: settings.language,
        voice: settings.voice,
        rate: settings.rate,
        onDone: () => {
          if (gen === generation) resolveSpeaking = null;
          resolve();
        },
        onError: (error) => {
          if (gen === generation) resolveSpeaking = null;
          reject(error);
        },
      });
    });
  }

  async function runTurn(text: string, gen: number): Promise<void> {
    const prepared = (deps.prepareText ? deps.prepareText(text) : text).trim();
    if (!prepared) {
      fail('no_speech');
      return;
    }
    const controller = new AbortController();
    abortController = controller;
    set({ phase: 'thinking', draft: null, error: null });
    let reply;
    try {
      reply = await deps.sendUserMessage(prepared, { signal: controller.signal });
    } catch (error) {
      if (gen !== generation) return;
      abortController = null;
      addEntry({ role: 'user', text: prepared, status: 'failed' });
      if (isCancellation(error)) set({ phase: restPhase() });
      else fail('llm_failed', error);
      return;
    }
    if (gen !== generation) return;
    abortController = null;
    addEntry({ role: 'user', text: prepared, status: 'complete', messageId: reply.userMessageId });

    if (reply.status !== 'complete') {
      addEntry({
        role: 'assistant',
        text: reply.assistantText,
        status: reply.status,
        messageId: reply.assistantMessageId,
        error: reply.error ?? undefined,
      });
      if (reply.status === 'cancelled') set({ phase: restPhase() });
      else set({ phase: 'error', error: { code: 'llm_failed', message: reply.error || MESSAGES.llm_failed } });
      return;
    }
    addEntry({ role: 'assistant', text: reply.assistantText, status: 'complete', messageId: reply.assistantMessageId });

    if (settings.speakReplies === false) {
      set({ phase: restPhase() });
      return;
    }
    set({ phase: 'speaking' });
    try {
      await speak(reply.assistantText, gen);
    } catch (error) {
      if (gen === generation) fail('tts_failed', error);
      return;
    }
    if (gen === generation) set({ phase: restPhase() });
  }

  async function finishRecording(gen: number): Promise<void> {
    if (press?.gen === gen) press = null;
    if (deps.systemSpeech) {
      set({ phase: 'transcribing', error: null });
      try {
        const text = await deps.systemSpeech.stop();
        if (gen === generation) await submitTranscript(text.trim(), gen);
      } catch (error) {
        if (gen === generation) fail('stt_failed', error);
      }
      return;
    }
    let audio: RecordedAudio;
    try {
      audio = await deps.recorder.stop();
    } catch (error) {
      if (gen === generation) fail('recording_failed', error);
      return;
    }
    if (gen !== generation) {
      await deps.recorder.deleteRecording?.(audio);
      return;
    }
    if (audio.durationMs < minRecordingMs) {
      await deps.recorder.deleteRecording?.(audio);
      fail('too_short');
      return;
    }

    const controller = new AbortController();
    abortController = controller;
    set({ phase: 'transcribing', error: null });
    let text: string;
    try {
      const stt = await deps.getSpeechToText();
      const result = await stt.transcribe(audio, { language: settings.language, signal: controller.signal });
      text = result.text.trim();
    } catch (error) {
      if (gen === generation) {
        abortController = null;
        if (isCancellation(error)) set({ phase: restPhase() });
        else fail('stt_failed', error);
      }
      return;
    } finally {
      await deps.recorder.deleteRecording?.(audio);
    }
    if (gen !== generation) return;
    abortController = null;
    await submitTranscript(text, gen);
  }

  async function submitTranscript(text: string, gen: number): Promise<void> {
    if (!text) {
      fail('no_speech');
      return;
    }

    const combined = snapshot.draft ? `${snapshot.draft} ${text}` : text;
    if (deps.shouldSend && !deps.shouldSend(combined)) {
      set({ phase: restPhase(), draft: combined });
      return;
    }
    await runTurn(combined, gen);
  }

  /** The turn continues in the background; every stage handles its own errors. */
  function background(work: Promise<void>): void {
    work.catch(() => {
      if (!disposed) fail('llm_failed');
    });
  }

  const pipeline: VoicePipeline = {
    getSnapshot: () => snapshot,

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    async pressIn() {
      if (disposed || snapshot.muted || press) return;
      const { phase } = snapshot;
      if (phase === 'recording' || phase === 'transcribing' || phase === 'thinking') return;
      if (phase === 'speaking') await interrupt();
      const gen = ++generation;
      const current = { gen, held: true, started: false };
      press = current;
      set({ phase: 'recording', error: null });

      if (deps.ensurePermission) {
        let granted = false;
        try {
          granted = await deps.ensurePermission();
        } catch (error) {
          if (gen === generation) {
            press = null;
            if (deps.systemSpeech) fail('stt_failed', error);
            else fail('permission_denied');
          }
          return;
        }
        if (gen !== generation) return;
        set({ permission: granted ? 'granted' : 'denied' });
        if (!granted) {
          press = null;
          fail('permission_denied');
          return;
        }
      }
      try {
        await capture.start(settings.language);
      } catch (error) {
        if (gen === generation) {
          press = null;
          fail(deps.systemSpeech ? 'stt_failed' : 'recording_failed', error);
        }
        return;
      }
      if (gen !== generation) {
        await capture.cancel();
        return;
      }
      current.started = true;
      // Released while the recorder was still starting.
      if (!current.held) background(finishRecording(gen));
    },

    async pressOut() {
      const current = press;
      if (!current || !current.held) return;
      current.held = false;
      if (current.started) background(finishRecording(current.gen));
    },

    async cancel() {
      await interrupt();
      set({ phase: restPhase(), error: null });
    },

    async stopSpeaking() {
      if (snapshot.phase !== 'speaking') return;
      await interrupt();
      set({ phase: restPhase() });
    },

    async setMuted(muted) {
      if (muted === snapshot.muted) return;
      if (!muted) {
        set({ muted: false, phase: snapshot.phase === 'muted' ? 'idle' : snapshot.phase });
        return;
      }
      if (snapshot.phase === 'recording') await interrupt();
      const phase = snapshot.phase;
      set({ muted: true, phase: phase === 'idle' || phase === 'recording' || phase === 'error' ? 'muted' : phase, error: null });
    },

    toggleMute() {
      return pipeline.setMuted(!snapshot.muted);
    },

    async sendDraft() {
      const draft = snapshot.draft;
      const { phase } = snapshot;
      if (!draft || (phase !== 'idle' && phase !== 'muted' && phase !== 'error')) return;
      background(runTurn(draft, ++generation));
    },

    discardDraft() {
      set({ draft: null });
    },

    clearError() {
      if (snapshot.phase === 'error') set({ phase: restPhase(), error: null });
      else set({ error: null });
    },

    updateSettings(patch) {
      settings = { ...settings, ...patch };
    },

    dispose() {
      void interrupt();
      listeners.clear();
      disposed = true;
    },
  };
  return pipeline;
}
