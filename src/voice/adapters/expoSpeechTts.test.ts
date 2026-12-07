import type * as Speech from 'expo-speech';

import { chunkForSpeech, markdownToSpeech, normalizeLanguageTag } from '../speechText';
import { ExpoSpeechTextToSpeech, type SpeechModuleLike } from './expoSpeechTts';

function fakeSpeech(maxSpeechInputLength = 4000) {
  const spoken: { text: string; options?: Speech.SpeechOptions }[] = [];
  const module: SpeechModuleLike & { stops: number } = {
    stops: 0,
    maxSpeechInputLength,
    speak: (text, options) => {
      spoken.push({ text, options });
    },
    stop: async () => {
      module.stops++;
    },
    getAvailableVoicesAsync: async () =>
      [
        { identifier: 'en-gb', name: 'Daniel', language: 'en-GB', quality: 'Default' },
        { identifier: 'en-us-std', name: 'Samantha', language: 'en_US', quality: 'Default' },
        { identifier: 'en-us-enh', name: 'Ava', language: 'en-US', quality: 'Enhanced' },
        { identifier: 'pl', name: 'Zosia', language: 'pl-PL', quality: 'Default' },
      ] as Speech.Voice[],
  };
  return { module, spoken };
}

describe('speech text helpers', () => {
  it('strips markdown and code blocks', () => {
    expect(markdownToSpeech('## Tip\n**Use** `const` and [docs](https://x.y).\n```ts\nlet a = 1;\n```\n- one\n- two')).toBe(
      'Tip\nUse const and docs.\none\ntwo',
    );
  });

  it('chunks long text on sentences within the limit', () => {
    const text = 'Short one. Another short one! ' + 'word '.repeat(30).trim() + '. Last?';
    const chunks = chunkForSpeech(text, 60);
    expect(chunks[0]).toBe('Short one. Another short one!');
    expect(chunks.every((c) => c.length <= 60)).toBe(true);
    expect(chunks[chunks.length - 1].endsWith('. Last?')).toBe(true);
    expect(chunks.join(' ').replace(/\s+/g, ' ')).toBe(text);
  });

  it('normalises language tags', () => {
    expect(normalizeLanguageTag('en_us')).toBe('en-US');
    expect(normalizeLanguageTag('PL')).toBe('pl');
  });
});

describe('ExpoSpeechTextToSpeech', () => {
  it('queues sentence chunks and reports done once, after the last chunk', () => {
    const { module, spoken } = fakeSpeech();
    const tts = new ExpoSpeechTextToSpeech(module, 25);
    const onDone = jest.fn();
    tts.speak('First sentence here. Second sentence here.', { language: 'en-US', voice: 'v1', rate: 0.9, onDone });

    expect(spoken.map((s) => s.text)).toEqual(['First sentence here.', 'Second sentence here.']);
    expect(spoken[0].options).toMatchObject({ language: 'en-US', voice: 'v1', rate: 0.9 });
    expect(spoken[0].options?.onDone).toBeUndefined();
    spoken[1].options?.onDone?.();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('drops callbacks after stop()', async () => {
    const { module, spoken } = fakeSpeech();
    const tts = new ExpoSpeechTextToSpeech(module);
    const onDone = jest.fn();
    const onError = jest.fn();
    tts.speak('Hello.', { onDone, onError });
    await tts.stop();
    spoken[0].options?.onDone?.();
    spoken[0].options?.onError?.(new Error('x'));
    expect(onDone).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  it('reports the first error only', () => {
    const { module, spoken } = fakeSpeech();
    const tts = new ExpoSpeechTextToSpeech(module, 20);
    const onError = jest.fn();
    tts.speak('One sentence here. Two sentence here.', { onError });
    spoken[0].options?.onError?.(new Error('boom'));
    spoken[1].options?.onError?.(new Error('boom2'));
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('completes immediately for empty text', () => {
    const { module } = fakeSpeech();
    const onDone = jest.fn();
    new ExpoSpeechTextToSpeech(module).speak('```\ncode\n```', { onDone });
    expect(onDone).toHaveBeenCalled();
  });

  it('lists voices for a language, exact region and enhanced first', async () => {
    const { module } = fakeSpeech();
    const voices = await new ExpoSpeechTextToSpeech(module).listVoices('en-US');
    expect(voices.map((v) => v.id)).toEqual(['en-us-enh', 'en-us-std', 'en-gb']);
    expect(voices[1].language).toBe('en-US');
    expect(await new ExpoSpeechTextToSpeech(module).listVoices()).toHaveLength(4);
  });
});
