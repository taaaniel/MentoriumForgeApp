import * as Speech from 'expo-speech';

import { chunkForSpeech, DEFAULT_MAX_CHUNK_LENGTH, markdownToSpeech, normalizeLanguageTag } from '../speechText';
import type { SpeakOptions, TextToSpeech, TtsVoice } from '../types';

/** The slice of `expo-speech` used here (injectable for tests). */
export interface SpeechModuleLike {
  speak(text: string, options?: Speech.SpeechOptions): void;
  stop(): Promise<void>;
  getAvailableVoicesAsync(): Promise<Speech.Voice[]>;
  readonly maxSpeechInputLength: number;
}

/** Sorts voices: exact language+region first, then enhanced quality, then name. */
export function filterVoices(voices: readonly TtsVoice[], language?: string): TtsVoice[] {
  const wanted = language ? normalizeLanguageTag(language) : '';
  const wantedBase = wanted.split('-')[0] ?? '';
  const matching = wanted ? voices.filter((v) => v.language.split('-')[0] === wantedBase) : [...voices];
  const score = (v: TtsVoice): number => (v.language === wanted ? 0 : 2) + (v.quality === 'enhanced' ? 0 : 1);
  return matching.sort((a, b) => score(a) - score(b) || a.name.localeCompare(b.name));
}

/**
 * {@link TextToSpeech} on the platform engine via `expo-speech` (bundled in Expo Go).
 * Markdown is stripped and long replies are queued as sentence chunks; `stop()` flushes the queue
 * and silences callbacks of the stopped utterance (generation counter).
 */
export class ExpoSpeechTextToSpeech implements TextToSpeech {
  private generation = 0;
  private readonly speech: SpeechModuleLike;
  private readonly maxChunk: number;

  constructor(speech: SpeechModuleLike = Speech, maxChunk: number = DEFAULT_MAX_CHUNK_LENGTH) {
    this.speech = speech;
    const platformMax = speech.maxSpeechInputLength > 0 ? speech.maxSpeechInputLength : Number.MAX_VALUE;
    this.maxChunk = Math.min(maxChunk, platformMax);
  }

  speak(text: string, options: SpeakOptions): void {
    const generation = ++this.generation;
    const chunks = chunkForSpeech(markdownToSpeech(text), this.maxChunk);
    const isCurrent = (): boolean => generation === this.generation;
    if (chunks.length === 0) {
      options.onDone?.();
      return;
    }
    let finished = false;
    const fail = (error: Error): void => {
      if (finished || !isCurrent()) return;
      finished = true;
      this.generation++;
      void this.speech.stop();
      options.onError?.(error);
    };
    // Replace anything still queued from a previous reply.
    void this.speech.stop();
    chunks.forEach((chunk, index) => {
      const last = index === chunks.length - 1;
      try {
        this.speech.speak(chunk, {
          language: options.language,
          voice: options.voice ?? undefined,
          rate: options.rate,
          onDone: last
            ? () => {
                if (finished || !isCurrent()) return;
                finished = true;
                options.onDone?.();
              }
            : undefined,
          onError: (error: Error) => fail(error),
        });
      } catch (error) {
        fail(error instanceof Error ? error : new Error('Nie udało się odtworzyć mowy.'));
      }
    });
  }

  async stop(): Promise<void> {
    this.generation++;
    await this.speech.stop();
  }

  async listVoices(language?: string): Promise<TtsVoice[]> {
    const voices = await this.speech.getAvailableVoicesAsync();
    return filterVoices(
      voices.map((v) => ({
        id: v.identifier,
        name: v.name,
        language: normalizeLanguageTag(v.language),
        quality: v.quality === Speech.VoiceQuality.Enhanced ? 'enhanced' : 'default',
      })),
      language,
    );
  }
}
