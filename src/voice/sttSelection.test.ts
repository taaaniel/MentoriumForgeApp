import { providerConfig } from '../ai/testing/mockFetch';
import { selectSttConfig } from './sttSelection';

const anthropic = providerConfig('anthropic', { id: 'claude', isDefault: true });
const openai = providerConfig('openai', { id: 'oai', isDefault: false });
const groq = providerConfig('openai-compatible', { id: 'groq', isDefault: false });

describe('selectSttConfig', () => {
  it('uses a different STT provider when the chat provider has no STT', () => {
    expect(selectSttConfig({ providerId: null }, [anthropic, groq, openai])).toEqual({ provider: openai, sttModel: 'whisper-1' });
  });

  it('prefers the agent provider when it supports STT', () => {
    const openai2 = providerConfig('openai', { id: 'oai2', isDefault: false });
    expect(selectSttConfig({ providerId: 'oai2' }, [openai, openai2])?.provider.id).toBe('oai2');
  });

  it('honours an explicit override and returns null when nothing fits', () => {
    expect(selectSttConfig({ providerId: null }, [anthropic, groq], { providerId: 'groq', sttModel: 'whisper-large-v3-turbo' })).toEqual({
      provider: groq,
      sttModel: 'whisper-large-v3-turbo',
    });
    expect(selectSttConfig({ providerId: null }, [anthropic, groq])).toBeNull();
  });
});
