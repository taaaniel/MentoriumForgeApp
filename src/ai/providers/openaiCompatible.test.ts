import { createProvider } from '../createProvider';
import { InMemoryKeyVault } from '../keyVault';
import { FAKE_KEY, mockFetch, providerConfig, type ScriptedReply } from '../testing/mockFetch';
import { AiError } from '../types';

const completion = (content: string | null, extra: Record<string, unknown> = {}) => ({
  id: 'cmpl-1',
  model: 'served-model',
  choices: [{ index: 0, message: { role: 'assistant', content }, finish_reason: 'stop' }],
  usage: { prompt_tokens: 12, completion_tokens: 3 },
  ...extra,
});

async function setup(kind: Parameters<typeof providerConfig>[0], replies: ScriptedReply[], opts: { key?: string | null; baseUrl?: string } = {}) {
  const mock = mockFetch(replies);
  const key = opts.key === undefined ? FAKE_KEY : opts.key;
  const vault = new InMemoryKeyVault(key ? { 'provider-1': key } : {});
  const provider = await createProvider(
    providerConfig(kind, { baseUrl: opts.baseUrl ?? 'https://example.test/v1/', params: { temperature: 0.4 } }),
    { fetch: mock.fetch, keyVault: vault, appInfo: { referer: 'https://mentorium.example', title: 'Mentorium Forge' } },
  );
  return { provider, calls: mock.calls };
}

describe('OpenAI-compatible adapter', () => {
  it('sends a chat completion with bearer auth, merged params and maps the response', async () => {
    const { provider, calls } = await setup('openai', [{ status: 200, json: completion('Cześć!') }]);
    const response = await provider.chat({
      model: 'gpt-x',
      messages: [
        { role: 'system', content: 'Bądź miły.' },
        { role: 'user', content: 'Hej' },
      ],
      maxTokens: 50,
    });

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('https://example.test/v1/chat/completions');
    expect(calls[0].method).toBe('POST');
    expect(calls[0].headers.Authorization).toBe(`Bearer ${FAKE_KEY}`);
    expect(calls[0].headers['Content-Type']).toBe('application/json');
    expect(calls[0].body).toEqual({
      model: 'gpt-x',
      messages: [
        { role: 'system', content: 'Bądź miły.' },
        { role: 'user', content: 'Hej' },
      ],
      stream: false,
      temperature: 0.4,
      max_tokens: 50,
    });
    expect(response).toEqual({ content: 'Cześć!', model: 'served-model', usage: { inputTokens: 12, outputTokens: 3 } });
  });

  it('falls back to the provider default model', async () => {
    const { provider, calls } = await setup('openai', [{ status: 200, json: completion('ok') }]);
    await provider.chat({ model: '', messages: [{ role: 'user', content: 'x' }] });
    expect(calls[0].body).toMatchObject({ model: 'test-model' });
  });

  it('adds response_format for JSON mode', async () => {
    const { provider, calls } = await setup('openai', [{ status: 200, json: completion('{"a":1}') }]);
    await provider.chat({ model: 'm', messages: [{ role: 'user', content: 'json pls' }], responseFormat: 'json' });
    expect(calls[0].body).toMatchObject({ response_format: { type: 'json_object' } });
  });

  it('does not silently drop JSON mode for openai on 400', async () => {
    const { provider, calls } = await setup('openai', [{ status: 400, json: { error: { message: 'bad format' } } }]);
    await expect(
      provider.chat({ model: 'm', messages: [{ role: 'user', content: 'x' }], responseFormat: 'json' }),
    ).rejects.toMatchObject({ code: 'bad_request', status: 400 });
    expect(calls).toHaveLength(1);
  });

  it.each(['lmstudio', 'ollama', 'openai-compatible', 'openrouter'] as const)(
    'retries without response_format when %s rejects JSON mode',
    async (kind) => {
      const { provider, calls } = await setup(kind, [
        { status: 400, json: { error: "'response_format.type' must be 'json_schema'" } },
        { status: 200, json: completion('{"ok":true}') },
      ], { key: kind === 'openrouter' ? FAKE_KEY : null, baseUrl: 'http://192.168.1.10:1234/v1' });
      const response = await provider.chat({ model: 'local', messages: [{ role: 'user', content: 'x' }], responseFormat: 'json' });
      expect(calls).toHaveLength(2);
      expect(calls[0].body).toHaveProperty('response_format');
      expect(calls[1].body).not.toHaveProperty('response_format');
      expect(response.content).toBe('{"ok":true}');
    },
  );

  it('omits Authorization for local servers without a key', async () => {
    const { provider, calls } = await setup('ollama', [{ status: 200, json: completion('hi') }], {
      key: null,
      baseUrl: 'http://192.168.1.10:11434/v1',
    });
    await provider.chat({ model: 'llama', messages: [{ role: 'user', content: 'x' }] });
    expect(calls[0].url).toBe('http://192.168.1.10:11434/v1/chat/completions');
    expect(calls[0].headers).not.toHaveProperty('Authorization');
  });

  it('sends OpenRouter attribution headers only for openrouter', async () => {
    const or = await setup('openrouter', [{ status: 200, json: completion('hi') }]);
    await or.provider.chat({ model: 'a/b', messages: [{ role: 'user', content: 'x' }] });
    expect(or.calls[0].headers['HTTP-Referer']).toBe('https://mentorium.example');
    expect(or.calls[0].headers['X-Title']).toBe('Mentorium Forge');

    const oa = await setup('openai', [{ status: 200, json: completion('hi') }]);
    await oa.provider.chat({ model: 'a', messages: [{ role: 'user', content: 'x' }] });
    expect(oa.calls[0].headers).not.toHaveProperty('HTTP-Referer');
  });

  it('accepts array content parts', async () => {
    const { provider } = await setup('openai-compatible', [
      { status: 200, json: completion(null, { choices: [{ message: { content: [{ type: 'text', text: 'A' }, { type: 'text', text: 'B' }] } }] }) },
    ]);
    const res = await provider.chat({ model: 'm', messages: [{ role: 'user', content: 'x' }] });
    expect(res.content).toBe('AB');
  });

  it('rejects empty / malformed responses as invalid_response', async () => {
    const { provider } = await setup('openai', [
      { status: 200, json: completion('') },
      { status: 200, json: { foo: 1 } },
    ]);
    await expect(provider.chat({ model: 'm', messages: [{ role: 'user', content: 'x' }] })).rejects.toMatchObject({ code: 'invalid_response' });
    await expect(provider.chat({ model: 'm', messages: [{ role: 'user', content: 'x' }] })).rejects.toMatchObject({ code: 'invalid_response' });
  });

  it('lists models via GET /models (sorted, unique)', async () => {
    const { provider, calls } = await setup('lmstudio', [
      { status: 200, json: { object: 'list', data: [{ id: 'qwen' }, { id: 'llama' }, { id: 'qwen' }] } },
    ], { key: null, baseUrl: 'http://10.0.0.5:1234/v1' });
    await expect(provider.listModels()).resolves.toEqual(['llama', 'qwen']);
    expect(calls[0]).toMatchObject({ url: 'http://10.0.0.5:1234/v1/models', method: 'GET' });
  });

  it('testConnection returns models on success', async () => {
    const { provider } = await setup('openai', [{ status: 200, json: { data: [{ id: 'm1' }] } }]);
    const result = await provider.testConnection();
    expect(result.ok).toBe(true);
    expect(result.models).toEqual(['m1']);
    expect(result.latencyMs).toBeGreaterThanOrEqual(0);
  });

  it('testConnection reports a Polish error on 401 without leaking the key', async () => {
    const { provider } = await setup('openai', [
      { status: 401, json: { error: { message: `Incorrect API key provided: ${FAKE_KEY}` } } },
    ]);
    const result = await provider.testConnection();
    expect(result.ok).toBe(false);
    expect(result.error).toContain('klucz API');
    expect(result.error).not.toContain(FAKE_KEY);
    expect(result.error).not.toContain('sk-test');
  });

  it('testConnection falls back to a 1-token chat when /models is missing', async () => {
    const { provider, calls } = await setup('openai-compatible', [
      { status: 404, text: 'Not Found' },
      { status: 200, json: completion('') },
    ]);
    const result = await provider.testConnection();
    expect(result.ok).toBe(true);
    expect(calls[1].url).toBe('https://example.test/v1/chat/completions');
    expect(calls[1].body).toMatchObject({ model: 'test-model', max_tokens: 1 });
  });

  it('surfaces AiError instances', async () => {
    const { provider } = await setup('openai', [{ status: 500, text: 'boom' }]);
    const error = await provider.chat({ model: 'm', messages: [{ role: 'user', content: 'x' }] }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AiError);
  });
});
