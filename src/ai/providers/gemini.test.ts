import { createProvider } from '../createProvider';
import { InMemoryKeyVault } from '../keyVault';
import { FAKE_KEY, captureAiError, mockFetch, providerConfig, type ScriptedReply } from '../testing/mockFetch';

const GEMINI_FAKE_KEY = 'AIzaFAKE_test_key_000000000';

const answer = (text: string, extra: Record<string, unknown> = {}) => ({
  candidates: [{ content: { role: 'model', parts: [{ text }] }, finishReason: 'STOP' }],
  usageMetadata: { promptTokenCount: 7, candidatesTokenCount: 2 },
  modelVersion: 'gemini-test-001',
  ...extra,
});

async function setup(replies: ScriptedReply[], key = GEMINI_FAKE_KEY) {
  const mock = mockFetch(replies);
  const provider = await createProvider(
    providerConfig('gemini', { baseUrl: 'https://generativelanguage.googleapis.com', defaultModel: 'gemini-test', params: { maxTokens: 256 } }),
    { fetch: mock.fetch, keyVault: new InMemoryKeyVault({ 'provider-1': key }) },
  );
  return { provider, calls: mock.calls };
}

describe('Gemini adapter', () => {
  it('maps roles, system instruction, JSON mode and uses the key header (not the URL)', async () => {
    const { provider, calls } = await setup([{ status: 200, json: answer('{"a":1}') }]);
    const response = await provider.chat({
      model: 'models/gemini-test',
      messages: [
        { role: 'system', content: 'Mów krótko.' },
        { role: 'user', content: 'Hej' },
        { role: 'assistant', content: 'Cześć' },
        { role: 'user', content: 'JSON' },
      ],
      temperature: 0.1,
      responseFormat: 'json',
    });

    expect(calls[0].url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent');
    expect(calls[0].url).not.toContain('key=');
    expect(calls[0].headers['x-goog-api-key']).toBe(GEMINI_FAKE_KEY);
    expect(calls[0].body).toEqual({
      contents: [
        { role: 'user', parts: [{ text: 'Hej' }] },
        { role: 'model', parts: [{ text: 'Cześć' }] },
        { role: 'user', parts: [{ text: 'JSON' }] },
      ],
      systemInstruction: { parts: [{ text: 'Mów krótko.' }] },
      generationConfig: { temperature: 0.1, maxOutputTokens: 256, responseMimeType: 'application/json' },
    });
    expect(response).toEqual({ content: '{"a":1}', model: 'gemini-test-001', usage: { inputTokens: 7, outputTokens: 2 } });
  });

  it('maps 400 API_KEY_INVALID to unauthorized and redacts the key', async () => {
    const { provider } = await setup([
      { status: 400, json: { error: { code: 400, message: `API key not valid. key=${GEMINI_FAKE_KEY}`, status: 'INVALID_ARGUMENT' } } },
    ]);
    const error = await captureAiError(provider.chat({ model: 'm', messages: [{ role: 'user', content: 'x' }] }));
    expect(error).toMatchObject({ code: 'unauthorized', status: 400 });
    expect(error.message).not.toContain(GEMINI_FAKE_KEY);
  });

  it('reports safety blocks as invalid_response', async () => {
    const { provider } = await setup([{ status: 200, json: { promptFeedback: { blockReason: 'SAFETY' } } }]);
    await expect(provider.chat({ model: 'm', messages: [{ role: 'user', content: 'x' }] })).rejects.toMatchObject({ code: 'invalid_response' });
  });

  it('lists generateContent models without the models/ prefix', async () => {
    const { provider, calls } = await setup([
      {
        status: 200,
        json: {
          models: [
            { name: 'models/gemini-b', supportedGenerationMethods: ['generateContent', 'countTokens'] },
            { name: 'models/embedding-x', supportedGenerationMethods: ['embedContent'] },
            { name: 'models/gemini-a', supportedGenerationMethods: ['generateContent'] },
          ],
        },
      },
    ]);
    await expect(provider.listModels()).resolves.toEqual(['gemini-a', 'gemini-b']);
    expect(calls[0].url).toBe('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000');
  });

  it('testConnection success', async () => {
    const { provider } = await setup([{ status: 200, json: { models: [{ name: 'models/gemini-a' }] } }], FAKE_KEY);
    await expect(provider.testConnection()).resolves.toMatchObject({ ok: true, models: ['gemini-a'] });
  });
});
