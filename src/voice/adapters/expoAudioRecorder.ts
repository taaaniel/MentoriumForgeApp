import { RecordingPresets, type AudioMode, type RecordingOptions } from 'expo-audio';

import type { AudioRecorderPort, RecordedAudio } from '../types';

/**
 * Recording preset for speech: AAC in `.m4a`, mono, 64 kbps (≈ 0.5 MB/min — far below the
 * 25 MB upload limit of OpenAI-compatible transcription endpoints). Metering on for a level meter.
 */
export const VOICE_RECORDING_OPTIONS: RecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  numberOfChannels: 1,
  bitRate: 64000,
  isMeteringEnabled: true,
};

export const VOICE_RECORDING_MIME_TYPE = 'audio/mp4';

/** The slice of expo-audio's `AudioRecorder` used here (structural, so tests can fake it). */
export interface RecorderLike {
  readonly isRecording: boolean;
  readonly uri: string | null;
  prepareToRecordAsync(options?: Partial<RecordingOptions>): Promise<void>;
  record(): void;
  stop(): Promise<void>;
  getStatus(): { durationMillis: number; metering?: number; url: string | null };
}

export interface ExpoAudioRecorderDeps {
  readonly recorder: RecorderLike;
  readonly setAudioModeAsync: (mode: Partial<AudioMode>) => Promise<void>;
  /** Deletes a local file; default no-op (wire expo-file-system `new File(uri).delete()`). */
  readonly deleteFile?: (uri: string) => void;
}

/**
 * iOS needs `allowsRecording` only while recording: in the play-and-record category the system
 * routes speech to the earpiece (very quiet), so it is switched off again after `stop()` so that
 * expo-speech plays through the loudspeaker. `playsInSilentMode` keeps TTS audible with the mute switch on.
 */
const RECORDING_MODE: Partial<AudioMode> = { allowsRecording: true, playsInSilentMode: true, shouldRouteThroughEarpiece: false };
const PLAYBACK_MODE: Partial<AudioMode> = { allowsRecording: false, playsInSilentMode: true, shouldRouteThroughEarpiece: false };

export class ExpoAudioRecorder implements AudioRecorderPort {
  private readonly deps: ExpoAudioRecorderDeps;

  constructor(deps: ExpoAudioRecorderDeps) {
    this.deps = deps;
  }

  async start(): Promise<void> {
    await this.deps.setAudioModeAsync(RECORDING_MODE);
    await this.deps.recorder.prepareToRecordAsync();
    this.deps.recorder.record();
  }

  async stop(): Promise<RecordedAudio> {
    const { recorder } = this.deps;
    const durationMs = recorder.getStatus().durationMillis;
    try {
      await recorder.stop();
    } finally {
      await this.restorePlayback();
    }
    const uri = recorder.uri ?? recorder.getStatus().url;
    if (!uri) throw new Error('Nagranie nie zostało zapisane.');
    return { uri, mimeType: VOICE_RECORDING_MIME_TYPE, durationMs };
  }

  async cancel(): Promise<void> {
    const { recorder } = this.deps;
    try {
      if (recorder.isRecording) await recorder.stop();
      const uri = recorder.uri;
      if (uri) this.deps.deleteFile?.(uri);
    } catch {
      // best effort
    }
    await this.restorePlayback();
  }

  async deleteRecording(audio: RecordedAudio): Promise<void> {
    try {
      this.deps.deleteFile?.(audio.uri);
    } catch {
      // file already gone
    }
  }

  getMetering(): number | undefined {
    return this.deps.recorder.isRecording ? this.deps.recorder.getStatus().metering : undefined;
  }

  private async restorePlayback(): Promise<void> {
    try {
      await this.deps.setAudioModeAsync(PLAYBACK_MODE);
    } catch {
      // audio mode is best effort
    }
  }
}
