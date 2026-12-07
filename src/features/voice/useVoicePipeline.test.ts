import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';
import { createElement } from 'react';

import { ensureDefaults } from '@/domain';
import { createScriptedLlmProvider } from '@/domain/testing';

import type { SendUserMessage, SpeechToText } from '../../voice/types';
import { createTestServices, createTestWrapper } from '../conversation/testing/testServices';
import { useConversation } from '../conversation/useConversation';
import { VoicePanel } from '../conversation/VoicePanel';
import { useVoiceSession } from './useVoiceSession';
import { useVoicePipeline, type UseVoicePipelineOptions } from './useVoicePipeline';

type RecognitionEvents = import('expo-speech-recognition').ExpoSpeechRecognitionNativeEventMap;
const mockRecognitionListeners = new Map<string, (event?: unknown) => void>();
const mockSystemRecognizer = {
  isRecognitionAvailable: jest.fn(() => true),
  getPermissionsAsync: jest.fn(async () => ({ granted: false, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  addListener: jest.fn((name: string, listener: (event?: unknown) => void) => {
    mockRecognitionListeners.set(name, listener);
    return { remove: () => mockRecognitionListeners.delete(name) };
  }),
  start: jest.fn(() => mockRecognitionListeners.get('start')?.()),
  stop: jest.fn(() => {
    const result: RecognitionEvents['result'] = {
      isFinal: true, results: [{ transcript: 'Dzień dobry', confidence: 1, segments: [] }],
    };
    mockRecognitionListeners.get('result')?.(result);
    mockRecognitionListeners.get('end')?.();
  }),
  abort: jest.fn(() => mockRecognitionListeners.get('end')?.()),
};

jest.mock('expo', () => ({
  ...jest.requireActual('expo'),
  requireOptionalNativeModule: (name: string) => name === 'ExpoSpeechRecognition' ? mockSystemRecognizer : null,
}));

interface MockRecorder {
  isRecording: boolean;
  uri: string | null;
  prepareToRecordAsync: jest.Mock<Promise<undefined>, []>;
  record: jest.Mock<void, []>;
  stop: jest.Mock<Promise<void>, []>;
  getStatus: jest.Mock<{ durationMillis: number; metering: number; url: string | null }, []>;
}
const mockRecorder: MockRecorder = {
  isRecording: false,
  uri: null as string | null,
  prepareToRecordAsync: jest.fn(async () => undefined),
  record: jest.fn(() => {
    mockRecorder.isRecording = true;
  }),
  stop: jest.fn(async () => {
    mockRecorder.isRecording = false;
    mockRecorder.uri = 'file:///cache/recording.m4a';
  }),
  getStatus: jest.fn((): { durationMillis: number; metering: number; url: string | null } => ({ durationMillis: 1800, metering: -20, url: mockRecorder.uri })),
};
const mockPermission = { granted: true, canAskAgain: true };

jest.mock('expo-audio', () => ({
  RecordingPresets: { HIGH_QUALITY: { extension: '.m4a', sampleRate: 44100, numberOfChannels: 2, bitRate: 128000 } },
  useAudioRecorder: jest.fn(() => mockRecorder),
  setAudioModeAsync: jest.fn(async () => undefined),
  getRecordingPermissionsAsync: jest.fn(async () => mockPermission),
  requestRecordingPermissionsAsync: jest.fn(async () => mockPermission),
}));

const mockSpoken: { text: string; options: { onDone?: () => void; language?: string } }[] = [];
jest.mock('expo-speech', () => ({
  VoiceQuality: { Default: 'Default', Enhanced: 'Enhanced' },
  maxSpeechInputLength: 4000,
  speak: jest.fn((text: string, options: { onDone?: () => void; language?: string }) => {
    mockSpoken.push({ text, options });
  }),
  stop: jest.fn(async () => undefined),
  getAvailableVoicesAsync: jest.fn(async () => [
    { identifier: 'pl-1', name: 'Zosia', language: 'pl-PL', quality: 'Default' },
    { identifier: 'en-1', name: 'Ava', language: 'en-US', quality: 'Enhanced' },
  ]),
}));

const mockDeleted: string[] = [];
jest.mock('expo-file-system', () => ({
  File: class {
    readonly uri: string;
    readonly exists = true;
    constructor(uri: string) {
      this.uri = uri;
    }
    delete(): void {
      mockDeleted.push(this.uri);
    }
  },
}));

const flush = async (): Promise<void> => {
  await act(async () => {
    for (let i = 0; i < 5; i++) await new Promise<void>((resolve) => setTimeout(resolve, 0));
  });
};

function options(overrides: Partial<UseVoicePipelineOptions> = {}): UseVoicePipelineOptions {
  const stt: SpeechToText = { transcribe: jest.fn(async () => ({ text: 'Dzień dobry koniec odpowiedzi' })) };
  const sendUserMessage: SendUserMessage = jest.fn(async () => ({
    assistantText: 'Witaj!',
    status: 'complete' as const,
    userMessageId: 'u1',
    assistantMessageId: 'a1',
  }));
  return { sendUserMessage, getSpeechToText: async () => stt, language: 'pl-PL', voice: null, ...overrides };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockSpoken.length = 0;
  mockDeleted.length = 0;
  mockRecorder.isRecording = false;
  mockRecorder.uri = null;
  mockSystemRecognizer.isRecognitionAvailable.mockReturnValue(true);
  mockPermission.granted = true;
  mockPermission.canAskAgain = true;
});

describe('useVoicePipeline', () => {
  it('runs a push-to-talk turn through expo-audio and expo-speech', async () => {
    const opts = options();
    const { result } = await renderHook(() => useVoicePipeline(opts));
    const audio = jest.requireMock<{ setAudioModeAsync: jest.Mock }>('expo-audio');
    expect(result.current.phase).toBe('idle');
    await flush();
    expect(result.current.permission).toBe('granted');

    await act(async () => result.current.pressIn());
    await flush();
    expect(result.current.phase).toBe('recording');
    expect(audio.setAudioModeAsync).toHaveBeenCalledWith(expect.objectContaining({ allowsRecording: true, playsInSilentMode: true }));
    expect(mockRecorder.record).toHaveBeenCalled();

    await act(async () => result.current.pressOut());
    await flush();
    expect(audio.setAudioModeAsync).toHaveBeenLastCalledWith(expect.objectContaining({ allowsRecording: false }));
    expect(opts.sendUserMessage).toHaveBeenCalledWith('Dzień dobry', expect.objectContaining({ signal: expect.any(Object) }));
    expect(mockDeleted).toEqual(['file:///cache/recording.m4a']);
    expect(result.current.phase).toBe('speaking');
    expect(mockSpoken[0]).toMatchObject({ text: 'Witaj!', options: { language: 'pl-PL' } });

    await act(async () => mockSpoken[0].options.onDone?.());
    await flush();
    expect(result.current.phase).toBe('idle');
    expect(result.current.transcript.map((e) => e.text)).toEqual(['Dzień dobry', 'Witaj!']);
  });

  it('exposes denied permission without recording', async () => {
    mockPermission.granted = false;
    mockPermission.canAskAgain = false;
    const { result } = await renderHook(() => useVoicePipeline(options()));
    await flush();
    expect(result.current.permission).toBe('denied');
    await act(async () => result.current.pressIn());
    await flush();
    expect(mockRecorder.record).not.toHaveBeenCalled();
    expect(result.current.error?.code).toBe('permission_denied');
  });

  it('toggles mute and stops speech on cancel; lists voices for the language', async () => {
    const speech = jest.requireMock<{ stop: jest.Mock }>('expo-speech');
    const { result } = await renderHook(() => useVoicePipeline(options()));
    await act(async () => result.current.toggleMute());
    expect(result.current).toMatchObject({ phase: 'muted', muted: true });
    await act(async () => result.current.toggleMute());
    await act(async () => result.current.cancel());
    expect(speech.stop).toHaveBeenCalled();
    expect(result.current.phase).toBe('idle');
    await expect(result.current.listVoices()).resolves.toEqual([{ id: 'pl-1', name: 'Zosia', language: 'pl-PL', quality: 'default' }]);
  });
});


it('uses system speech without an STT provider and refreshes the persisted chat transcript', async () => {
  const llm = createScriptedLlmProvider();
  const { repos, services } = createTestServices(llm);
  const { agents: [agent] } = await ensureDefaults(repos);
  llm.push('Witaj!');
  const { conversation } = await services.conversations.start(agent.id);
  llm.push('Dzień dobry, jak się masz?');

  const { result } = await renderHook(() => {
    const chat = useConversation(conversation.id);
    const voice = useVoiceSession({
      conversationId: conversation.id,
      agent,
      onTurnSettled: () => void chat.reloadMessages(),
    });
    return { chat, voice };
  }, { wrapper: createTestWrapper(services) });
  await waitFor(() => expect(result.current.chat.state.status).toBe('ready'));

  await act(async () => result.current.voice.pressIn());
  await flush();
  await act(async () => result.current.voice.pressOut());
  await waitFor(() => expect(result.current.chat.messages.map((message) => message.content)).toEqual([
    'Witaj!', 'Dzień dobry', 'Dzień dobry, jak się masz?',
  ]));
  expect(mockSpoken.at(-1)?.text).toBe('Dzień dobry, jak się masz?');
  expect(mockSystemRecognizer.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  expect(mockSystemRecognizer.start).toHaveBeenCalledWith(expect.objectContaining({ lang: agent.language }));
  expect(mockRecorder.record).not.toHaveBeenCalled();
  expect(mockRecognitionListeners.size).toBe(0);
});

it('cancels system recognition without sending text to the agent', async () => {
  const opts = options({ useSystemSpeech: true });
  const { result } = await renderHook(() => useVoicePipeline(opts));
  await act(async () => result.current.pressIn());
  await flush();
  expect(result.current.phase).toBe('recording');
  await act(async () => result.current.cancel());
  await flush();
  expect(result.current.phase).toBe('idle');
  expect(mockSystemRecognizer.abort).toHaveBeenCalledTimes(1);
  expect(opts.sendUserMessage).not.toHaveBeenCalled();
  expect(mockRecognitionListeners.size).toBe(0);
});

it('explains unavailable system speech and does not fall back to provider transcription', async () => {
  mockSystemRecognizer.isRecognitionAvailable.mockReturnValue(false);
  const getSpeechToText = jest.fn(options().getSpeechToText);
  const opts = options({ useSystemSpeech: true, getSpeechToText });
  const { result } = await renderHook(() => useVoicePipeline(opts));

  await act(async () => result.current.pressIn());
  await waitFor(() => expect(result.current.error?.message).toContain('Systemowe rozpoznawanie mowy jest niedostępne'));
  expect(result.current.systemSpeechAvailability).toBe('unavailable');
  expect(mockSystemRecognizer.start).not.toHaveBeenCalled();
  expect(mockRecorder.record).not.toHaveBeenCalled();
  expect(getSpeechToText).not.toHaveBeenCalled();
});


it('offers text or explicit provider transcription when the system recognizer is unavailable', async () => {
  mockSystemRecognizer.isRecognitionAvailable.mockReturnValue(false);
  const { repos, services } = createTestServices();
  const { agents: [agent] } = await ensureDefaults(repos);
  const onUseText = jest.fn();
  await render(createElement(VoicePanel, {
    conversationId: 'conversation',
    agent,
    onTurnSettled: jest.fn(),
    onUseText,
  }), { wrapper: createTestWrapper(services) });

  expect(screen.queryByTestId('voice-ptt')).toBeNull();
  expect(screen.queryByText('Gotowy do rozmowy')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Wróć do czatu tekstowego' }));
  expect(onUseText).toHaveBeenCalledTimes(1);

  await fireEvent.press(screen.getByRole('button', { name: 'Użyj transkrypcji dostawcy AI' }));
  expect(screen.getByTestId('voice-ptt')).toBeOnTheScreen();
  expect(mockRecorder.record).not.toHaveBeenCalled();
});
