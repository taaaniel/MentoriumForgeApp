import { AiError, type AiErrorCode } from './types';

/** Upper bound for provider-supplied detail appended to a Polish message. */
const MAX_DETAIL_LENGTH = 200;

/**
 * Token-like strings that must never reach UI or logs even if a provider echoes them
 * (OpenAI `sk-…`, Anthropic `sk-ant-…`, Google `AIza…`, OpenRouter `sk-or-…`, bearer tokens).
 */
const SECRET_PATTERNS: readonly RegExp[] = [
  /\bsk-[A-Za-z0-9_\-*]{6,}/g,
  /\bAIza[A-Za-z0-9_-]{10,}/g,
  /\bBearer\s+[A-Za-z0-9._\-~+/]{8,}=*/gi,
  /([?&]key=)[^&\s"']+/gi,
];

/** Removes known secrets and anything that looks like an API key from `text`. */
export function redactSecrets(text: string, secrets: readonly string[] = []): string {
  let result = text;
  for (const secret of secrets) {
    if (secret.length >= 4) {
      result = result.split(secret).join('[ukryty klucz]');
    }
  }
  for (const pattern of SECRET_PATTERNS) {
    result = result.replace(pattern, (match: string, prefix?: unknown) =>
      typeof prefix === 'string' && match.startsWith(prefix) ? `${prefix}[ukryty klucz]` : '[ukryty klucz]',
    );
  }
  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Pulls a human-readable message out of the common provider error envelopes:
 * OpenAI / OpenRouter / Gemini `{ error: { message } }`, Anthropic `{ type: 'error', error: { message } }`,
 * Ollama `{ error: 'text' }`.
 */
export function extractProviderErrorMessage(bodyText: string): string | undefined {
  const trimmed = bodyText.trim();
  if (trimmed.length === 0) return undefined;
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (isRecord(parsed)) {
      const err = parsed.error;
      if (typeof err === 'string') return err;
      if (isRecord(err) && typeof err.message === 'string') return err.message;
      if (typeof parsed.message === 'string') return parsed.message;
    }
    return undefined;
  } catch {
    // Non-JSON body (e.g. HTML from a proxy) — only a short plain-text excerpt is useful.
    return trimmed.startsWith('<') ? undefined : trimmed;
  }
}

function shorten(text: string): string {
  const singleLine = text.replace(/\s+/g, ' ').trim();
  return singleLine.length > MAX_DETAIL_LENGTH ? `${singleLine.slice(0, MAX_DETAIL_LENGTH)}…` : singleLine;
}

const STATUS_MESSAGES: Record<Exclude<AiErrorCode, 'network' | 'timeout' | 'cancelled' | 'invalid_response' | 'not_configured'>, string> = {
  unauthorized: 'Dostawca odrzucił klucz API. Sprawdź, czy klucz jest poprawny i aktywny.',
  rate_limited: 'Przekroczono limit zapytań u dostawcy. Spróbuj ponownie za chwilę.',
  bad_request: 'Dostawca odrzucił zapytanie. Sprawdź nazwę modelu i adres serwera.',
  server: 'Serwer dostawcy AI zwrócił błąd. Spróbuj ponownie później.',
};

/** Detects provider responses that signal an invalid key despite a 400 (Gemini `API_KEY_INVALID`). */
function looksLikeInvalidKey(detail: string | undefined): boolean {
  if (!detail) return false;
  return /API_KEY_INVALID|API key not valid|invalid api key|invalid x-api-key/i.test(detail);
}

/** Maps an HTTP status (plus optional body) to a Polish {@link AiError}. Never includes the API key. */
export function errorFromStatus(status: number, bodyText: string, secrets: readonly string[] = []): AiError {
  const rawDetail = extractProviderErrorMessage(bodyText);
  const detail = rawDetail ? shorten(redactSecrets(rawDetail, secrets)) : undefined;
  const withDetail = (base: string): string => (detail ? `${base} (HTTP ${status}: ${detail})` : `${base} (HTTP ${status})`);

  if (status === 401 || status === 403 || (status === 400 && looksLikeInvalidKey(rawDetail))) {
    return new AiError('unauthorized', withDetail(STATUS_MESSAGES.unauthorized), status);
  }
  if (status === 429) {
    return new AiError('rate_limited', withDetail(STATUS_MESSAGES.rate_limited), status);
  }
  if (status === 408) {
    return new AiError('timeout', withDetail('Serwer dostawcy nie odpowiedział na czas.'), status);
  }
  if (status === 404) {
    return new AiError('bad_request', withDetail('Nie znaleziono zasobu — sprawdź adres serwera i nazwę modelu.'), status);
  }
  if (status >= 500) {
    return new AiError('server', withDetail(STATUS_MESSAGES.server), status);
  }
  return new AiError('bad_request', withDetail(STATUS_MESSAGES.bad_request), status);
}

export const cancelledError = (): AiError => new AiError('cancelled', 'Anulowano zapytanie do modelu.');

export const timeoutError = (timeoutMs: number): AiError =>
  new AiError('timeout', `Dostawca AI nie odpowiedział w ciągu ${Math.round(timeoutMs / 1000)} s.`);

export const networkError = (): AiError =>
  new AiError(
    'network',
    'Brak połączenia z dostawcą AI. Sprawdź internet, adres serwera, a dla modelu lokalnego — czy telefon jest w tej samej sieci Wi-Fi.',
  );

export const invalidResponseError = (reason: string): AiError =>
  new AiError('invalid_response', `Nieprawidłowa odpowiedź dostawcy AI: ${reason}`);

export const notConfiguredError = (reason: string): AiError => new AiError('not_configured', reason);

/** Normalises any thrown value to an AiError without leaking secrets. */
export function toAiError(error: unknown, secrets: readonly string[] = []): AiError {
  if (error instanceof AiError) {
    return new AiError(error.code, redactSecrets(error.message, secrets), error.status);
  }
  return new AiError('invalid_response', 'Nieoczekiwany błąd podczas komunikacji z dostawcą AI.');
}
