import { z } from 'zod';

import type { AiProviderConfig, AiProviderKind } from '../../domain/types';
import type { RecordedAudio, SpeechToText, TranscribeOptions, Transcript } from '../../voice/types';
import { cancelledError, errorFromStatus, invalidResponseError, networkError, notConfiguredError, timeoutError } from '../errors';
import { DEFAULT_TIMEOUT_MS } from '../http';
import { isPlaceholderBaseUrl, normalizeBaseUrl, providerLabel, requiresApiKey } from '../providerDefaults';
import { AiError, type FetchFn, type KeyVault } from '../types';

/**
 * Speech-to-Text over the OpenAI-compatible `POST {baseUrl}/audio/transcriptions` endpoint
 * (multipart/form-data: `file`, `model`, `language`, `response_format=json`).
 *
 * Works with: OpenAI (`whisper-1`, `gpt-4o-transcribe`, `gpt-4o-mini-transcribe`), Groq
 * (`https://api.groq.com/openai/v1`, `whisper-large-v3-turbo`), LocalAI, speaches/faster-whisper-server,
 * whisper.cpp `server --inference-path /v1/audio/transcriptions` — configured as kind `openai` or
 * `openai-compatible`. Anthropic, Ollama and LM Studio have no transcription endpoint.
 */

/** RN FormData file part: React Native's networking layer streams the file from `uri`. */
export interface MultipartFilePart {
  readonly uri: string;
  readonly name: string;
  readonly type: string;
}

/** The slice of React Native `FormData` used here (DOM typings do not know file parts). */
export interface MultipartBody {
  append(name: string, value: string | MultipartFilePart): void;
}

/** STT = a stored provider config (base URL, kind, key id) + the transcription model. */
export interface SttConfig {
  readonly provider: AiProviderConfig;
  readonly sttModel: string;
}

export interface SttFactoryDeps {
  readonly fetch: FetchFn;
  readonly keyVault: KeyVault;
  readonly timeoutMs?: number;
  /** Defaults to the global (React Native) `FormData`; injectable for tests. */
  readonly createFormData?: () => MultipartBody;
}

export type SttSupport = 'openai-transcriptions' | 'none';

/** Which provider kinds can serve `/audio/transcriptions`. */
export function sttSupport(kind: AiProviderKind): SttSupport {
  switch (kind) {
    case 'openai':
    case 'openai-compatible':
    case 'openrouter': // unverified — a 404 is reported as "endpoint not available"
      return 'openai-transcriptions';
    case 'anthropic':
    case 'gemini': // Gemini transcribes via generateContent (not implemented in the MVP)
    case 'ollama':
    case 'lmstudio':
      return 'none';
    default: {
      const unknownKind: never = kind;
      return unknownKind;
    }
  }
}

/** Suggested transcription model per kind ('' → user must type one). */
export function defaultSttModel(kind: AiProviderKind): string {
  return kind === 'openai' ? 'whisper-1' : '';
}

const transcriptionSchema = z.object({ text: z.string(), language: z.string().optional() });

function defaultFormData(): MultipartBody {
  // React Native's FormData accepts `{ uri, name, type }` parts; the DOM lib typing does not.
  return new FormData() as unknown as MultipartBody;
}

function extensionFor(audio: RecordedAudio): string {
  const fromUri = /\.([a-z0-9]{2,5})(?:\?|#|$)/i.exec(audio.uri)?.[1];
  if (fromUri) return fromUri.toLowerCase();
  if (/wav/.test(audio.mimeType)) return 'wav';
  if (/mpeg|mp3/.test(audio.mimeType)) return 'mp3';
  if (/webm/.test(audio.mimeType)) return 'webm';
  return 'm4a';
}

function configError(config: SttConfig, baseUrl: string, apiKey: string | null): AiError | null {
  const { kind } = config.provider;
  if (sttSupport(kind) === 'none') {
    return notConfiguredError(
      `Dostawca „${providerLabel(kind)}” nie obsługuje zamiany mowy na tekst. Wybierz do transkrypcji dostawcę OpenAI lub serwer zgodny z OpenAI (np. Groq, lokalny Whisper).`,
    );
  }
  if (baseUrl.length === 0) return notConfiguredError(`Uzupełnij adres serwera dla dostawcy „${providerLabel(kind)}”.`);
  if (isPlaceholderBaseUrl(baseUrl)) {
    return notConfiguredError('Zastąp fragment <…> w adresie serwera adresem IP komputera w sieci Wi-Fi.');
  }
  if (!/^https?:\/\//i.test(baseUrl)) return notConfiguredError('Adres serwera musi zaczynać się od http:// lub https://.');
  if (requiresApiKey(kind) && !apiKey) {
    return notConfiguredError(`Brak klucza API dla dostawcy „${providerLabel(kind)}”. Dodaj klucz w ustawieniach.`);
  }
  if (config.sttModel.trim().length === 0) return notConfiguredError('Nie wybrano modelu transkrypcji mowy.');
  return null;
}

/**
 * Builds a {@link SpeechToText} for an OpenAI-compatible transcription endpoint.
 * The key is read once from the vault, kept in memory only and redacted from errors.
 * Misconfiguration does not throw here — `transcribe()` rejects with AiError 'not_configured'.
 */
export async function createOpenAiTranscription(config: SttConfig, deps: SttFactoryDeps): Promise<SpeechToText> {
  let apiKey: string | null;
  try {
    apiKey = (await deps.keyVault.getApiKey(config.provider.id))?.trim() || null;
  } catch {
    throw notConfiguredError('Nie udało się odczytać klucza API z bezpiecznego magazynu urządzenia.');
  }
  const baseUrl = normalizeBaseUrl(config.provider.baseUrl);
  const problem = configError(config, baseUrl, apiKey);
  const timeoutMs = deps.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const secrets = apiKey ? [apiKey] : [];
  const createFormData = deps.createFormData ?? defaultFormData;

  async function transcribe(audio: RecordedAudio, options: TranscribeOptions): Promise<Transcript> {
    if (problem) throw problem;
    const { signal } = options;
    if (signal?.aborted) throw cancelledError();

    const form = createFormData();
    form.append('file', { uri: audio.uri, name: `recording.${extensionFor(audio)}`, type: audio.mimeType });
    form.append('model', config.sttModel.trim());
    form.append('response_format', 'json');
    const language = options.language?.trim().replace(/_/g, '-').split('-')[0]?.toLowerCase();
    if (language) form.append('language', language);

    const headers: Record<string, string> = { Accept: 'application/json' };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    // No Content-Type: the platform adds `multipart/form-data; boundary=…`.

    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    const onAbort = (): void => controller.abort();
    signal?.addEventListener('abort', onAbort);

    let status: number;
    let text: string;
    try {
      const response = await deps.fetch(`${baseUrl}/audio/transcriptions`, {
        method: 'POST',
        headers,
        body: form as unknown as BodyInit,
        signal: controller.signal,
      });
      status = response.status;
      text = await response.text();
    } catch {
      if (signal?.aborted) throw cancelledError();
      if (timedOut) throw timeoutError(timeoutMs);
      throw networkError();
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }

    if (status === 404) {
      throw new AiError(
        'bad_request',
        'Serwer nie udostępnia transkrypcji mowy (/audio/transcriptions). Sprawdź adres serwera lub wybierz innego dostawcę do rozpoznawania mowy.',
        404,
      );
    }
    if (status === 413) {
      throw new AiError('bad_request', 'Nagranie jest za duże dla dostawcy transkrypcji. Nagraj krótszą wypowiedź.', 413);
    }
    if (status < 200 || status >= 300) throw errorFromStatus(status, text, secrets);

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      // Some local servers ignore response_format and return plain text.
      if (text.trim().length > 0 && !text.trim().startsWith('<')) return { text: text.trim() };
      throw invalidResponseError('odpowiedź transkrypcji nie jest poprawnym JSON-em.');
    }
    const result = transcriptionSchema.safeParse(parsed);
    if (!result.success) throw invalidResponseError('brak pola text w odpowiedzi transkrypcji.');
    return { text: result.data.text.trim(), language: result.data.language };
  }

  return { transcribe };
}
