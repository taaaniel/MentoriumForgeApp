import { AiError } from '../ai/types';
import type { AudioRecorderPort, RecordedAudio, SendUserMessage, SpeakOptions, SpeechToText, TextToSpeech, VoiceTurnReply } from './types';
import { createVoicePipeline, type VoicePipelineDeps, type VoicePhase } from './voicePipeline';

/* ───────────── fakes ───────────── */

class FakeRecorder implements AudioRecorderPort {
  recording = false;
  durationMs = 1500;
  startError: Error | null = null;
  readonly deleted: string[] = [];
  cancels = 0;
  private counter = 0;
  async start(): Promise<void> {
    if (this.startError) throw this.startError;
    this.recording = true;
  }
  async stop(): Promise<RecordedAudio> {
    this.recording = false;
    return { uri: `file:///rec-${++this.counter}.m4a`, mimeType: 'audio/mp4', durationMs: this.durationMs };
  }
  async cancel(): Promise<void> {
    this.recording = false;
    this.cancels++;
  }
  async deleteRecording(audio: RecordedAudio): Promise<void> {
    this.deleted.push(audio.uri);
  }
}

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
}
function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

class FakeStt implements SpeechToText {
  readonly calls: { uri: string; language?: string; signal?: AbortSignal }[] = [];
  next: Deferred<{ text: string }> | null = null;
  texts: string[] = ['Hello mentor.'];
  transcribe(audio: RecordedAudio, options: { language?: string; signal?: AbortSignal }) {
    this.calls.push({ uri: audio.uri, language: options.language, signal: options.signal });
    if (this.next) {
      const d = this.next;
      this.next = null;
      options.signal?.addEventListener('abort', () => d.reject(new AiError('cancelled', 'Anulowano')));
      return d.promise;
    }
    return Promise.resolve({ text: this.texts.shift() ?? '' });
  }
}

class FakeTts implements TextToSpeech {
  readonly spoken: { text: string; options: SpeakOptions }[] = [];
  stops = 0;
  speak(text: string, options: SpeakOptions): void {
    this.spoken.push({ text, options });
  }
  async stop(): Promise<void> {
    this.stops++;
  }
  async listVoices() {
    return [];
  }
  finish(): void {
    this.spoken[this.spoken.length - 1]?.options.onDone?.();
  }
  error(): void {
    this.spoken[this.spoken.length - 1]?.options.onError?.(new Error('engine failed'));
  }
}

const flush = async (): Promise<void> => {
  for (let i = 0; i < 5; i++) await new Promise<void>((resolve) => setTimeout(resolve, 0));
};

function setup(overrides: Partial<VoicePipelineDeps> = {}) {
  const recorder = new FakeRecorder();
  const stt = new FakeStt();
  const tts = new FakeTts();
  const sent: { text: string; signal: AbortSignal }[] = [];
  let reply: VoiceTurnReply = { assistantText: 'Hi! **Ready**?', status: 'complete', userMessageId: 'u1', assistantMessageId: 'a1' };
  let pendingReply: Deferred<VoiceTurnReply> | null = null;
  const sendUserMessage: SendUserMessage = (text, { signal }) => {
    sent.push({ text, signal });
    if (pendingReply) {
      const d = pendingReply;
      signal.addEventListener('abort', () => d.resolve({ assistantText: '', status: 'cancelled' }));
      return d.promise;
    }
    return Promise.resolve(reply);
  };
  let id = 0;
  const pipeline = createVoicePipeline({
    recorder,
    getSpeechToText: async () => stt,
    tts,
    sendUserMessage,
    settings: { language: 'en-US', voice: 'voice-1', rate: 1.1 },
    createId: () => `e${++id}`,
    ...overrides,
  });
  const phases: VoicePhase[] = [];
  pipeline.subscribe(() => {
    const phase = pipeline.getSnapshot().phase;
    if (phases[phases.length - 1] !== phase) phases.push(phase);
  });
  return {
    pipeline,
    recorder,
    stt,
    tts,
    sent,
    phases,
    setReply: (r: VoiceTurnReply) => (reply = r),
    holdReply: () => (pendingReply = deferred<VoiceTurnReply>()),
  };
}

async function talk(pipeline: ReturnType<typeof setup>['pipeline']): Promise<void> {
  await pipeline.pressIn();
  await pipeline.pressOut();
  await flush();
}

/* ───────────── tests ───────────── */

describe('voice pipeline', () => {
  it('runs record → STT → LLM → TTS → idle with transcript entries', async () => {
    const { pipeline, stt, tts, sent, phases, recorder } = setup();
    await talk(pipeline);

    expect(stt.calls[0]).toMatchObject({ uri: 'file:///rec-1.m4a', language: 'en-US' });
    expect(sent[0].text).toBe('Hello mentor.');
    expect(tts.spoken[0].text).toBe('Hi! **Ready**?');
    expect(tts.spoken[0].options).toMatchObject({ language: 'en-US', voice: 'voice-1', rate: 1.1 });
    expect(pipeline.getSnapshot().phase).toBe('speaking');

    tts.finish();
    await flush();
    expect(phases).toEqual(['recording', 'transcribing', 'thinking', 'speaking', 'idle']);
    expect(pipeline.getSnapshot().transcript).toEqual([
      { id: 'e1', role: 'user', text: 'Hello mentor.', status: 'complete', messageId: 'u1' },
      { id: 'e2', role: 'assistant', text: 'Hi! **Ready**?', status: 'complete', messageId: 'a1' },
    ]);
    expect(recorder.deleted).toEqual(['file:///rec-1.m4a']);
  });

  it('handles release before the recorder finished starting', async () => {
    const { pipeline, sent } = setup();
    const pressing = pipeline.pressIn();
    await pipeline.pressOut();
    await pressing;
    await flush();
    expect(sent).toHaveLength(1);
  });

  it('treats very short presses as accidental', async () => {
    const { pipeline, recorder, stt } = setup();
    recorder.durationMs = 100;
    await talk(pipeline);
    expect(stt.calls).toHaveLength(0);
    expect(pipeline.getSnapshot()).toMatchObject({ phase: 'error', error: { code: 'too_short' } });
    expect(recorder.deleted).toHaveLength(1);
  });

  it('reports denied microphone permission', async () => {
    const { pipeline, recorder } = setup({ ensurePermission: async () => false });
    await pipeline.pressIn();
    expect(recorder.recording).toBe(false);
    expect(pipeline.getSnapshot()).toMatchObject({ phase: 'error', permission: 'denied', error: { code: 'permission_denied' } });
  });

  it('maps recorder, STT and empty-speech failures', async () => {
    const a = setup();
    a.recorder.startError = new Error('busy');
    await a.pipeline.pressIn();
    expect(a.pipeline.getSnapshot().error?.code).toBe('recording_failed');

    const b = setup({ getSpeechToText: async () => Promise.reject(new AiError('not_configured', 'Brak dostawcy STT.')) });
    await talk(b.pipeline);
    expect(b.pipeline.getSnapshot().error).toEqual({ code: 'stt_failed', message: 'Brak dostawcy STT.', aiCode: 'not_configured' });
    expect(b.recorder.deleted).toHaveLength(1);

    const c = setup();
    c.stt.texts = ['   '];
    await talk(c.pipeline);
    expect(c.pipeline.getSnapshot().error?.code).toBe('no_speech');
    expect(c.sent).toHaveLength(0);
  });

  it('surfaces a failed assistant reply as llm_failed', async () => {
    const { pipeline, setReply, tts } = setup();
    setReply({ assistantText: '', status: 'failed', error: 'Limit zapytań.' });
    await talk(pipeline);
    expect(tts.spoken).toHaveLength(0);
    expect(pipeline.getSnapshot().error).toEqual({ code: 'llm_failed', message: 'Limit zapytań.' });
    expect(pipeline.getSnapshot().transcript.map((e) => e.status)).toEqual(['complete', 'failed']);
  });

  it('surfaces TTS failures', async () => {
    const { pipeline, tts } = setup();
    await talk(pipeline);
    tts.error();
    await flush();
    expect(pipeline.getSnapshot().error?.code).toBe('tts_failed');
  });

  it('cancels during transcription (aborts STT, nothing sent)', async () => {
    const { pipeline, stt, sent } = setup();
    stt.next = deferred();
    await pipeline.pressIn();
    await pipeline.pressOut();
    await flush();
    expect(pipeline.getSnapshot().phase).toBe('transcribing');
    await pipeline.cancel();
    await flush();
    expect(stt.calls[0].signal?.aborted).toBe(true);
    expect(sent).toHaveLength(0);
    expect(pipeline.getSnapshot().phase).toBe('idle');
  });

  it('cancels while thinking (aborts the LLM call) and ignores the late reply', async () => {
    const { pipeline, sent, holdReply, tts } = setup();
    holdReply();
    await talk(pipeline);
    expect(pipeline.getSnapshot().phase).toBe('thinking');
    await pipeline.cancel();
    await flush();
    expect(sent[0].signal.aborted).toBe(true);
    expect(tts.spoken).toHaveLength(0);
    expect(pipeline.getSnapshot().phase).toBe('idle');
  });

  it('cancels a recording without transcribing it', async () => {
    const { pipeline, recorder, stt } = setup();
    await pipeline.pressIn();
    await pipeline.cancel();
    await pipeline.pressOut();
    await flush();
    expect(recorder.cancels).toBe(1);
    expect(stt.calls).toHaveLength(0);
    expect(pipeline.getSnapshot().phase).toBe('idle');
  });

  it('barge-in: pressing talk while speaking stops TTS and records', async () => {
    const { pipeline, tts, recorder } = setup();
    await talk(pipeline);
    expect(pipeline.getSnapshot().phase).toBe('speaking');
    await pipeline.pressIn();
    expect(tts.stops).toBe(1);
    expect(recorder.recording).toBe(true);
    expect(pipeline.getSnapshot().phase).toBe('recording');
    tts.finish(); // late callback of the interrupted utterance is ignored
    await flush();
    expect(pipeline.getSnapshot().phase).toBe('recording');
  });

  it('stopSpeaking returns to idle', async () => {
    const { pipeline, tts } = setup();
    await talk(pipeline);
    await pipeline.stopSpeaking();
    expect(tts.stops).toBe(1);
    expect(pipeline.getSnapshot().phase).toBe('idle');
  });

  it('mute discards an active recording, blocks talk and returns to muted after a reply', async () => {
    const { pipeline, recorder, stt, tts } = setup();
    await pipeline.pressIn();
    await pipeline.toggleMute();
    expect(recorder.cancels).toBe(1);
    expect(pipeline.getSnapshot()).toMatchObject({ phase: 'muted', muted: true });
    await talk(pipeline);
    expect(stt.calls).toHaveLength(0);

    await pipeline.toggleMute();
    expect(pipeline.getSnapshot().phase).toBe('idle');
    await talk(pipeline);
    await pipeline.setMuted(true);
    expect(pipeline.getSnapshot().phase).toBe('speaking'); // mute does not silence the mentor
    tts.finish();
    await flush();
    expect(pipeline.getSnapshot().phase).toBe('muted');
  });

  it('holds incomplete answers as a draft and sends once complete', async () => {
    const { pipeline, stt, sent } = setup({
      shouldSend: (text) => /koniec odpowiedzi$/i.test(text),
      prepareText: (text) => text.replace(/\s*koniec odpowiedzi$/i, ''),
    });
    stt.texts = ['First part,', 'second part koniec odpowiedzi'];
    await talk(pipeline);
    expect(pipeline.getSnapshot()).toMatchObject({ phase: 'idle', draft: 'First part,' });
    expect(sent).toHaveLength(0);
    await talk(pipeline);
    expect(sent[0].text).toBe('First part, second part');
    expect(pipeline.getSnapshot().draft).toBeNull();
  });

  it('sendDraft sends the held text on demand; speakReplies=false skips TTS', async () => {
    const { pipeline, sent, tts } = setup({ shouldSend: () => false, settings: { language: 'pl-PL', speakReplies: false } });
    await talk(pipeline);
    await pipeline.sendDraft();
    await flush();
    expect(sent[0].text).toBe('Hello mentor.');
    expect(tts.spoken).toHaveLength(0);
    expect(pipeline.getSnapshot().phase).toBe('idle');
  });
});
