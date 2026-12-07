import { createProvider } from '../createProvider';
import { InMemoryKeyVault } from '../keyVault';
import { FAKE_KEY, mockFetch, providerConfig, type ScriptedReply } from '../testing/mockFetch';

const message = (text: string, extra: Record<string, unknown> = {}) => ({
  id: 'msg_1',
  type: 'message',
  role: 'assistant',
  model: 'claude-sonnet-5-5',
  content: [{ type: 'text', text }],
  stop_reason: 'end_turn',
  usage: { input_tokens: 20, output_tokens: 5 },
  ...extra,
});

async function setup(replies: ScriptedReply[], baseUrl = 'https://api.anthropic.com', params = {}) {
  const mock = mockFetch(replies);
  const provider = await createProvider(providerConfig('anthropic', { baseUrl, defaultModel: 'claude-sonnet-5-5', params }), {
    fetch: mock.fetch,
    keyVault: new InMemoryKeyVault({ 'provider-1': FAKE_KEY }),
  });
  return { provider, calls: mock.calls };
}

describe('Anthropic adapter', () => {
  it('posts to /v1/messages with x-api-key, version header and hoisted system prompt', async () => {
    const { provider, calls } = await setup([{ status: 200, json: message('Dzień dobry') }]);
    const response = await provider.chat({
      model: '',
      messages: [
        { role: 'system', content: 'Jesteś mentorem.' },
        { role: 'system', content: 'Odpowiadaj po polsku.' },
        { role: 'user', content: 'Hej' },
        { role: 'assistant', content: 'Cześć' },
        { role: 'user', content: 'Co dalej?' },
      ],
    });

    expect(calls[0].url).toBe('https://api.anthropic.com/v1/messages');
    expect(calls[0].headers['x-api-key']).toBe(FAKE_KEY);
    expect(calls[0].headers['anthropic-version']).toBe('2023-06-01');
    expect(calls[0].headers).not.toHaveProperty('anthropic-dangerous-direct-browser-access');
    expect(calls[0].headers).not.toHaveProperty('Authorization');
    expect(calls[0].body).toEqual({
      model: 'claude-sonnet-5-5',
      max_tokens: 4096,
      system: 'Jesteś mentorem.\n\nOdpowiadaj po polsku.',
      messages: [
        { role: 'user', content: 'Hej' },
        { role: 'assistant', content: 'Cześć' },
        { role: 'user', content: 'Co dalej?' },
      ],
    });
    expect(response).toEqual({ content: 'Dzień dobry', model: 'claude-sonnet-5-5', usage: { inputTokens: 20, outputTokens: 5 } });
  });

  it('tolerates a base URL ending in /v1', async () => {
    const { provider, calls } = await setup([{ status: 200, json: message('ok') }], 'https://api.anthropic.com/v1/');
    await provider.chat({ model: 'm', messages: [{ role: 'user', content: 'x' }] });
    expect(calls[0].url).toBe('https://api.anthropic.com/v1/messages');
  });

  it('retries without sampling params when the model rejects temperature', async () => {
    const { provider, calls } = await setup(
      [
        { status: 400, json: { type: 'error', error: { type: 'invalid_request_error', message: 'temperature is not supported for this model' } } },
        { status: 200, json: message('ok') },
      ],
      'https://api.anthropic.com',
      { temperature: 0.2 },
    );
    await provider.chat({ model: 'm', messages: [{ role: 'user', content: 'x' }], topP: 0.9 });
    expect(calls[0].body).toMatchObject({ temperature: 0.2, top_p: 0.9 });
    expect(calls[1].body).not.toHaveProperty('temperature');
    expect(calls[1].body).not.toHaveProperty('top_p');
  });

  it('maps refusal and empty answers to invalid_response', async () => {
    const { provider } = await setup([
      { status: 200, json: message('', { content: [], stop_reason: 'refusal' }) },
      { status: 200, json: message('', { content: [], stop_reason: 'max_tokens' }) },
    ]);
    await expect(provider.chat({ model: 'm', messages: [{ role: 'user', content: 'x' }] })).rejects.toMatchObject({
      code: 'invalid_response',
      message: expect.stringContaining('odmówił'),
    });
    await expect(provider.chat({ model: 'm', messages: [{ role: 'user', content: 'x' }] })).rejects.toMatchObject({
      code: 'invalid_response',
      message: expect.stringContaining('limit tokenów'),
    });
  });

  it('lists models via GET /v1/models', async () => {
    const { provider, calls } = await setup([
      { status: 200, json: { data: [{ id: 'claude-sonnet-5-5', type: 'model' }, { id: 'claude-haiku-5-5', type: 'model' }], has_more: false } },
    ]);
    await expect(provider.listModels()).resolves.toEqual(['claude-haiku-5-5', 'claude-sonnet-5-5']);
    expect(calls[0].url).toBe('https://api.anthropic.com/v1/models?limit=1000');
    expect(calls[0].headers['x-api-key']).toBe(FAKE_KEY);
  });

  it('testConnection maps 529 overloaded to a server error', async () => {
    const { provider } = await setup([{ status: 529, json: { type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } } }]);
    const result = await provider.testConnection();
    expect(result.ok).toBe(false);
    expect(result.error).toContain('Serwer dostawcy');
  });
});
