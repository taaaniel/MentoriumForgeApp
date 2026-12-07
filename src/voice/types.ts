/**
 * Voice engine ports (Speech-to-Text → LLM → Text-to-Speech).
 *
 * Pure TypeScript: nothing here imports React Native, Expo or fetch. Adapters live in
 * `src/ai/stt/` (cloud / local STT), `src/voice/adapters/` (expo-audio, expo-speech,
 * expo-file-system) and are wired together by `src/features/voice/`.
 */

/* ───────────────────────────── Audio ───────────────────────────── */

/** A finished local recording. */
export interface RecordedAudio {
  /** Local `file://` URI of the recording (cache directory). */
  readonly uri: string;
  /** MIME type sent to STT providers, e.g. `audio/mp4` for `.m4a`. */
  readonly mimeType: string;
  readonly durationMs: number;
}

export type MicrophonePermission = 'unknown' | 'granted' | 'denied';

/**
 * Push-to-talk microphone. One recording at a time.
 * Mute is handled by the pipeline (a muted pipeline never starts the recorder and
 * discards an in-progress recording) — the platform recorder has no mute switch.
 */
export interface AudioRecorderPort {
  /** Prepares the audio session and starts recording. Rejects when the recorder cannot start. */
  start(): Promise<void>;
  /** Stops recording and returns the file. */
  stop(): Promise<RecordedAudio>;
  /** Stops (if recording) and throws the recording away. Never rejects. */
  cancel(): Promise<void>;
  /** Deletes a recording file after it is no longer needed (privacy). Never rejects. */
  deleteRecording?(audio: RecordedAudio): Promise<void>;
  /** Current input level in dBFS (≈ -160…0) when metering is enabled; undefined otherwise. */
  getMetering?(): number | undefined;
}

/* ───────────────────────── Speech-to-Text ───────────────────────── */

export interface TranscribeOptions {
  /** BCP-47 language of the speech, e.g. `en-US` / `pl-PL`. Adapters reduce it to what the provider accepts. */
  readonly language?: string;
  readonly signal?: AbortSignal;
}

export interface Transcript {
  readonly text: string;
  /** Language detected by the provider (when reported). */
  readonly language?: string;
}

/** Captures live speech with the platform recognizer. */
export interface SystemSpeechInput {
  start(language: string): Promise<void>;
  stop(): Promise<string>;
  cancel(): Promise<void>;
}

/** Rejects with `AiError` (see src/ai/types.ts) — 'cancelled' when `signal` aborts. */
export interface SpeechToText {
  transcribe(audio: RecordedAudio, options: TranscribeOptions): Promise<Transcript>;
}

/* ───────────────────────── Text-to-Speech ───────────────────────── */

export interface TtsVoice {
  /** Platform identifier passed back as `SpeakOptions.voice` (stored in `Agent.voice`). */
  readonly id: string;
  readonly name: string;
  /** BCP-47 tag, normalised to `xx-YY`. */
  readonly language: string;
  readonly quality: 'default' | 'enhanced';
}

export interface SpeakOptions {
  readonly language?: string;
  /** Voice identifier from {@link TextToSpeech.listVoices}; null/undefined → platform default for `language`. */
  readonly voice?: string | null;
  /** 1.0 = normal speed. */
  readonly rate?: number;
  /** Called once when the whole text has been spoken. Not called after `stop()`. */
  readonly onDone?: () => void;
  /** Called once on failure. Not called after `stop()`. */
  readonly onError?: (error: Error) => void;
}

export interface TextToSpeech {
  /** Starts speaking `text` (replaces anything currently spoken). */
  speak(text: string, options: SpeakOptions): void;
  /** Stops immediately; pending callbacks of the stopped utterance are dropped. */
  stop(): Promise<void>;
  /** Installed voices, optionally only those matching `language` (best match first). */
  listVoices(language?: string): Promise<TtsVoice[]>;
}

/* ─────────────────────────── Pipeline I/O ─────────────────────────── */

/** Result of one conversation turn, as reported by the injected `sendUserMessage`. */
export interface VoiceTurnReply {
  /** Persisted user message id (if the conversation service stored one). */
  readonly userMessageId?: string;
  readonly assistantMessageId?: string;
  readonly assistantText: string;
  readonly status: 'complete' | 'failed' | 'cancelled';
  /** Human readable (Polish) error for 'failed'. */
  readonly error?: string | null;
}

export type SendUserMessage = (text: string, options: { readonly signal: AbortSignal }) => Promise<VoiceTurnReply>;

/* ───────────────────── Realtime (future extension) ───────────────────── */

/**
 * FUTURE EXTENSION — interface only, deliberately NOT implemented.
 *
 * A speech-to-speech session (OpenAI Realtime, Gemini Live …) that streams microphone audio and
 * receives audio + transcripts over WebRTC/WebSocket, replacing the STT → LLM → TTS pipeline.
 *
 * Security constraint: realtime APIs must NOT be opened from the device with a long-lived BYOK
 * API key. They require a backend that mints short-lived ephemeral tokens (`ephemeralToken`
 * below). Mentorium Forge has no backend in the MVP, so this stays unimplemented.
 * Native audio streaming would additionally need a development build (WebRTC module).
 */
export interface RealtimeVoiceSessionOptions {
  /** Short-lived client secret minted by a backend. Never a provider's long-lived API key. */
  readonly ephemeralToken: string;
  readonly model: string;
  readonly language: string;
  readonly instructions: string;
  readonly voice?: string;
}

export type RealtimeVoiceEvent =
  | { readonly type: 'state'; readonly state: 'connecting' | 'listening' | 'thinking' | 'speaking' | 'closed' }
  | { readonly type: 'transcript'; readonly role: 'user' | 'assistant'; readonly text: string; readonly final: boolean }
  | { readonly type: 'error'; readonly message: string };

export interface RealtimeVoiceSession {
  connect(options: RealtimeVoiceSessionOptions): Promise<void>;
  /** Barge-in: stops the assistant's current audio. */
  interrupt(): void;
  setMicrophoneMuted(muted: boolean): void;
  subscribe(listener: (event: RealtimeVoiceEvent) => void): () => void;
  close(): Promise<void>;
}
