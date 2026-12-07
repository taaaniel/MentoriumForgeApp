import { InMemoryKeyVault } from '../keyVault';
import { captureAiError, FAKE_KEY, mockFetch, providerConfig, type ScriptedReply } from '../testing/mockFetch';
import type { AiProviderKind } from '../../domain/types';
import { createOpenAiTranscription, defaultSttModel, sttSupport, type MultipartBody, type MultipartFilePart } from './openaiTranscription';

class FakeForm implements MultipartBody {
  readonly parts: [string, string | MultipartFilePart][] = [];
  append(name: string, value: string | MultipartFilePart): void {
    this.parts.push([name, value]);
  }
}

const audio = { uri: 'file:///cache/rec-1.m4a', mimeType: 'audio/mp4', durationMs: 2500 };

async function setup(
  replies: ScriptedReply[],
  opts: { kind?: AiProviderKind; key?: string | null; model?: string; baseUrl?: string } = {},
) {
  const mock = mockFetch(replies);
  const key = opts.key === undefined ? FAKE_KEY : opts.key;
  const forms: FakeForm[] = [];
  const stt = await createOpenAiTranscription(
    {
      provider: providerConfig(opts.kind ?? 'openai', { baseUrl: opts.baseUrl ?? 'https://example.test/v1/' }),
      sttModel: opts.model ?? 'whisper-1',
    },
    {
      fetch: mock.fetch,
      keyVault: new InMemoryKeyVault(key ? { 'provider-1': key } : {}),
      createFormData: () => {
        const form = new FakeForm();
        forms.push(form);
        return form;
      },
    },
  );
  return { stt, calls: mock.calls, forms };
}

describe('OpenAI-compatible transcription', () => {
  it('posts multipart audio with bearer auth and returns the text', async () => {
    const { stt, calls, forms } = await setup([{ status: 200, json: { text: '  Hello there. ', language: 'english' } }]);
    const result = await stt.transcribe(audio, { language: 'en-US' });

    expect(result).toEqual({ text: 'Hello there.', language: 'english' });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('https://example.test/v1/audio/transcriptions');
    expect(calls[0].method).toBe('POST');
    expect(calls[0].headers.Authorization).toBe(`Bearer ${FAKE_KEY}`);
    expect(calls[0].headers['Content-Type']).toBeUndefined();
    expect(forms[0].parts).toEqual([
      ['file', { uri: audio.uri, name: 'recording.m4a', type: 'audio/mp4' }],
      ['model', 'whisper-1'],
      ['response_format', 'json'],
      ['language', 'en'],
    ]);
  });

  it('omits auth for keyless local servers and accepts a plain-text body', async () => {
    const { stt, calls } = await setup([{ status: 200, text: 'Cześć' }], {
      kind: 'openai-compatible',
      key: null,
      model: 'Systran/faster-whisper-small',
      baseUrl: 'http://192.168.1.10:8000/v1',
    });
    await expect(stt.transcribe(audio, {})).resolves.toEqual({ text: 'Cześć' });
    expect(calls[0].headers.Authorization).toBeUndefined();
  });

  it('maps 401 to unauthorized without leaking the key', async () => {
    const { stt } = await setup([{ status: 401, json: { error: { message: `Incorrect API key provided: ${FAKE_KEY}` } } }]);
    const error = await captureAiError(stt.transcribe(audio, {}));
    expect(error.code).toBe('unauthorized');
    expect(error.message).not.toContain(FAKE_KEY);
  });

  it('explains a missing endpoint (404)', async () => {
    const { stt } = await setup([{ status: 404, text: 'Not Found' }]);
    const error = await captureAiError(stt.transcribe(audio, {}));
    expect(error).toMatchObject({ code: 'bad_request', status: 404 });
    expect(error.message).toContain('/audio/transcriptions');
  });

  it('maps network failures and invalid JSON shapes', async () => {
    const { stt } = await setup([{ networkError: true }, { status: 200, json: { nope: 1 } }]);
    expect((await captureAiError(stt.transcribe(audio, {}))).code).toBe('network');
    expect((await captureAiError(stt.transcribe(audio, {}))).code).toBe('invalid_response');
  });

  it('aborts in-flight requests as cancelled', async () => {
    const { stt } = await setup([{ hang: true }]);
    const controller = new AbortController();
    const pending = stt.transcribe(audio, { signal: controller.signal });
    controller.abort();
    expect((await captureAiError(pending)).code).toBe('cancelled');
  });

  it('rejects providers without STT and missing keys/models as not_configured', async () => {
    for (const opts of [{ kind: 'anthropic' as const }, { key: null }, { model: ' ' }]) {
      const { stt, calls } = await setup([], opts);
      expect((await captureAiError(stt.transcribe(audio, {}))).code).toBe('not_configured');
      expect(calls).toHaveLength(0);
    }
  });

  it('reports support and default models per kind', () => {
    expect(sttSupport('openai')).toBe('openai-transcriptions');
    expect(sttSupport('anthropic')).toBe('none');
    expect(sttSupport('ollama')).toBe('none');
    expect(defaultSttModel('openai')).toBe('whisper-1');
    expect(defaultSttModel('openai-compatible')).toBe('');
  });
});
