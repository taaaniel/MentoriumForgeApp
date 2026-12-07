import { AiError } from '../../ai/types';
import type { ChatRequest, ChatResponse, LlmProvider } from '../../ai/types';

/**
 * Scripted fake LLM for tests and Storybook. Each `chat` call consumes the next
 * step of the script:
 * - string → returned as the assistant content
 * - AiError → thrown
 * - function → called with the request (may return a string or throw)
 * - { hang: true } → waits until the request's AbortSignal fires (for cancel tests)
 * Abort is always honoured: an aborted signal throws AiError('cancelled').
 */
export type ScriptStep =
  | string
  | AiError
  | ((request: ChatRequest) => string | Promise<string>)
  | { readonly hang: true };

export interface ScriptedLlmProvider extends LlmProvider {
  /** Every request received, in order (for asserting the context). */
  readonly requests: ChatRequest[];
  /** Appends more steps. */
  push(...steps: ScriptStep[]): void;
  /** Steps not yet consumed. */
  remaining(): number;
}

function cancelled(): AiError {
  return new AiError('cancelled', 'Anulowano odpowiedź');
}

export function createScriptedLlmProvider(script: readonly ScriptStep[] = [], fallback?: string): ScriptedLlmProvider {
  const queue: ScriptStep[] = [...script];
  const requests: ChatRequest[] = [];

  async function run(step: ScriptStep, request: ChatRequest): Promise<string> {
    if (typeof step === 'string') return step;
    if (step instanceof AiError) throw step;
    if (typeof step === 'function') return step(request);
    return new Promise<string>((_resolve, reject) => {
      const signal = request.signal;
      if (!signal) {
        reject(new AiError('timeout', 'Brak odpowiedzi (hang bez AbortSignal)'));
        return;
      }
      signal.addEventListener('abort', () => reject(cancelled()), { once: true });
    });
  }

  return {
    kind: 'openai-compatible',
    capabilities: { jsonMode: true, listModels: true, streaming: false },
    requests,
    push(...steps) {
      queue.push(...steps);
    },
    remaining() {
      return queue.length;
    },
    async chat(request): Promise<ChatResponse> {
      requests.push(request);
      if (request.signal?.aborted) throw cancelled();
      const step = queue.shift();
      if (step === undefined) {
        if (fallback !== undefined) return { content: fallback, model: request.model };
        throw new AiError('server', 'Scripted provider: no more responses');
      }
      const content = await run(step, request);
      if (request.signal?.aborted) throw cancelled();
      return { content, model: request.model };
    },
    async listModels() {
      return ['fake-model'];
    },
    async testConnection() {
      return { ok: true, latencyMs: 1, models: ['fake-model'] };
    },
  };
}
