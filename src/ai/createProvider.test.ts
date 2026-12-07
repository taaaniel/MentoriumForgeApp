import { createProvider } from './createProvider';
import { InMemoryKeyVault } from './keyVault';
import { FAKE_KEY, captureAiError, mockFetch, providerConfig, type ScriptedReply } from './testing/mockFetch';
import type { KeyVault } from './types';

async function openai(replies: ScriptedReply[], timeoutMs?: number) {
  const mock = mockFetch(replies);
  const provider = await createProvider(providerConfig('openai'), {
    fetch: mock.fetch,
    keyVault: new InMemoryKeyVault({ 'provider-1': FAKE_KEY }),
    timeoutMs,
  });
  return { provider, calls: mock.calls };
}

const ask = { model: 'm', messages: [{ role: 'user' as const, content: 'x' }] };

describe('createProvider — error mapping', () => {
  it.each([
    [401, 'unauthorized', false],
    [403, 'unauthorized', false],
    [404, 'bad_request', false],
    [400, 'bad_request', false],
    [422, 'bad_request', false],
    [429, 'rate_limited', true],
    [408, 'timeout', true],
    [500, 'server', true],
    [503, 'server', true],
  ])('HTTP %i → %s (retryable=%s)', async (status, code, retryable) => {
    const { provider } = await openai([{ status, json: { error: { message: 'details' } } }]);
    const error = await captureAiError(provider.chat(ask));
    expect(error).toMatchObject({ code, status, retryable });
    expect(error.message).toContain(`HTTP ${status}`);
  });

  it('maps a fetch rejection to network', async () => {
    const { provider } = await openai([{ networkError: true }]);
    await expect(provider.chat(ask)).rejects.toMatchObject({ code: 'network', retryable: true });
  });

  it('maps an elapsed timeout to timeout', async () => {
    const { provider } = await openai([{ hang: true }], 20);
    await expect(provider.chat(ask)).rejects.toMatchObject({ code: 'timeout', retryable: true });
  });

  it('maps caller abort to cancelled (in flight and before start)', async () => {
    const { provider } = await openai([{ hang: true }]);
    const controller = new AbortController();
    const pending = provider.chat({ ...ask, signal: controller.signal });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ code: 'cancelled', retryable: false });

    const pre = new AbortController();
    pre.abort();
    await expect(provider.chat({ ...ask, signal: pre.signal })).rejects.toMatchObject({ code: 'cancelled' });
  });

  it('maps a non-JSON 200 body to invalid_response', async () => {
    const { provider } = await openai([{ status: 200, text: '<html>proxy</html>' }]);
    await expect(provider.chat(ask)).rejects.toMatchObject({ code: 'invalid_response' });
  });

  it('never includes the key in error messages', async () => {
    const { provider } = await openai([{ status: 401, json: { error: { message: `bad key ${FAKE_KEY} Bearer ${FAKE_KEY}` } } }]);
    const error = await captureAiError(provider.chat(ask));
    expect(error.message).not.toContain(FAKE_KEY);
    expect(error.message).toContain('[ukryty klucz]');
  });
});

describe('createProvider — configuration', () => {
  it('rejects calls with not_configured when a required key is missing, without hitting the network', async () => {
    const mock = mockFetch([]);
    const provider = await createProvider(providerConfig('anthropic'), { fetch: mock.fetch, keyVault: new InMemoryKeyVault() });
    await expect(provider.chat(ask)).rejects.toMatchObject({ code: 'not_configured' });
    const test = await provider.testConnection();
    expect(test.ok).toBe(false);
    expect(test.error).toContain('Brak klucza API');
    expect(mock.calls).toHaveLength(0);
  });

  it('rejects placeholder LAN URLs', async () => {
    const mock = mockFetch([]);
    const provider = await createProvider(providerConfig('ollama', { baseUrl: 'http://<LAN-IP>:11434/v1' }), {
      fetch: mock.fetch,
      keyVault: new InMemoryKeyVault(),
    });
    await expect(provider.listModels()).rejects.toMatchObject({ code: 'not_configured' });
    expect(mock.calls).toHaveLength(0);
  });

  it('rejects a missing model', async () => {
    const mock = mockFetch([]);
    const provider = await createProvider(providerConfig('openai', { defaultModel: '' }), {
      fetch: mock.fetch,
      keyVault: new InMemoryKeyVault({ 'provider-1': FAKE_KEY }),
    });
    await expect(provider.chat({ ...ask, model: ' ' })).rejects.toMatchObject({ code: 'not_configured' });
  });

  it('picks the adapter by kind and exposes capabilities', async () => {
    const vault = new InMemoryKeyVault({ 'provider-1': FAKE_KEY });
    const { fetch } = mockFetch([]);
    const anthropic = await createProvider(providerConfig('anthropic'), { fetch, keyVault: vault });
    const lm = await createProvider(providerConfig('lmstudio'), { fetch, keyVault: vault });
    expect(anthropic.kind).toBe('anthropic');
    expect(anthropic.capabilities.jsonMode).toBe(false);
    expect(lm.kind).toBe('lmstudio');
    expect(lm.capabilities.listModels).toBe(true);
  });

  it('wraps key-vault failures without leaking details', async () => {
    const failing: KeyVault = {
      getApiKey: () => Promise.reject(new Error('keychain exploded')),
      setApiKey: () => Promise.resolve(),
      deleteApiKey: () => Promise.resolve(),
    };
    await expect(createProvider(providerConfig('openai'), { fetch: mockFetch([]).fetch, keyVault: failing })).rejects.toMatchObject({
      code: 'not_configured',
    });
  });
});
