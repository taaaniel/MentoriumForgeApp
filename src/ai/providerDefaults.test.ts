import { AI_PROVIDER_KINDS, PROVIDER_DEFAULTS, baseUrlWarning, isPlaceholderBaseUrl, requiresApiKey, validateBaseUrl } from './providerDefaults';

describe('providerDefaults', () => {
  it('covers every kind', () => {
    for (const kind of AI_PROVIDER_KINDS) {
      expect(PROVIDER_DEFAULTS[kind].kind).toBe(kind);
      expect(PROVIDER_DEFAULTS[kind].label.length).toBeGreaterThan(0);
    }
  });

  it('requires keys only for cloud providers', () => {
    expect(requiresApiKey('openai')).toBe(true);
    expect(requiresApiKey('anthropic')).toBe(true);
    expect(requiresApiKey('gemini')).toBe(true);
    expect(requiresApiKey('openrouter')).toBe(true);
    expect(requiresApiKey('ollama')).toBe(false);
    expect(requiresApiKey('lmstudio')).toBe(false);
    expect(requiresApiKey('openai-compatible')).toBe(false);
  });

  it('detects LAN placeholders', () => {
    expect(isPlaceholderBaseUrl(PROVIDER_DEFAULTS.ollama.defaultBaseUrl)).toBe(true);
    expect(isPlaceholderBaseUrl('http://192.168.1.2:11434/v1')).toBe(false);
  });

  it('validates base URLs', () => {
    expect(validateBaseUrl('')).not.toBeNull();
    expect(validateBaseUrl('http://<LAN-IP>:1234/v1')).not.toBeNull();
    expect(validateBaseUrl('ftp://x')).not.toBeNull();
    expect(validateBaseUrl('https://api.openai.com/v1')).toBeNull();
    expect(baseUrlWarning('ollama', 'http://localhost:11434/v1')).not.toBeNull();
    expect(baseUrlWarning('openai-compatible', 'http://localhost:8000/v1')).toBeNull();
  });
});
