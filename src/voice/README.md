# Voice engine

The chat defaults to **system speech recognition (iOS Speech / Android SpeechRecognizer) → `conversationService.sendUserMessage` → TTS (expo-speech)**. The agent receives the recognized text. The OS may use its own online recognition service.

| Layer | File |
|---|---|
| Ports (`SpeechToText`, `TextToSpeech`, `AudioRecorderPort`, `RealtimeVoiceSession` interface only) | `types.ts` |
| State machine (pure TS, unit-tested with fakes) | `voicePipeline.ts` |
| Markdown stripping, sentence chunking, language tags | `speechText.ts` |
| Live system recognition | `adapters/systemSpeech.ts` |
| Optional provider STT selection | `sttSelection.ts` |
| expo-audio recorder / expo-speech TTS adapters | `adapters/` |
| OpenAI-compatible `/audio/transcriptions` | `src/ai/stt/` |
| React hooks for screens (`useVoiceSession`, `useVoicePipeline`) | `src/features/voice/` |

Phases: `idle | muted | recording | transcribing | thinking | speaking | error`. Pressing talk while the mentor speaks
stops TTS (barge-in). `cancel()` aborts STT/LLM and stops TTS at any stage. Mute is a microphone mute: it discards a
recording in progress and blocks talk; it does not silence the mentor (use `stopSpeaking`).
Recordings are deleted after transcription.

## Expo Go vs development build
- System speech needs a native build with the `expo-speech-recognition` plugin. Expo Go can still open the chat in text mode. If native recognition is unavailable, the microphone shows an explanation.
- When system recognition is unavailable, the user can opt into provider transcription for the current voice panel. An explicit provider/model passed to `useVoiceSession` also selects the alternate recorder and provider transcription path.
- Realtime speech-to-speech (OpenAI Realtime, Gemini Live) needs a backend that mints ephemeral tokens and a WebRTC
  module (dev build). Long-lived BYOK keys must never open a realtime session from the device, so only the
  `RealtimeVoiceSession` interface exists.

## Permissions
- iOS: the recognition plugin sets localized microphone and speech recognition permission descriptions.
- Android: the recognition plugin adds `RECORD_AUDIO` and recognition service visibility.
- The app requests permissions on first use and offers a link to system settings if access is denied.
- iOS audio session: `allowsRecording` is on only while recording; otherwise TTS goes to the quiet earpiece.

## STT providers
| Kind | STT |
|---|---|
| `openai` | yes (`whisper-1` default; `gpt-4o-transcribe`, `gpt-4o-mini-transcribe`) |
| `openai-compatible` | yes if the server exposes `/audio/transcriptions` (Groq, LocalAI, speaches/faster-whisper, whisper.cpp `--inference-path /v1/audio/transcriptions`). The model must be set explicitly. |
| `openrouter` | treated as compatible, not verified; a 404 is reported as "endpoint not available" |
| `anthropic`, `ollama`, `lmstudio` | no |
| `gemini` | no (generateContent with inline audio is possible but not implemented) |

Agents chat with one provider and transcribe with another. Until the domain stores an explicit choice,
`selectSttConfig` uses the agent's provider if it supports STT, otherwise the first configured OpenAI provider.
The proposed contract is to add nullable `Agent.sttProviderId` and `Agent.sttModel` (SQLite columns plus backup), which would replace the fallback.
