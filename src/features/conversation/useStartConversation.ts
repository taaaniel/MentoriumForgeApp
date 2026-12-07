import { useCallback, useEffect, useRef, useState } from 'react';

import { AiError } from '@/ai';
import { useAppServices } from '@/app-services';
import { errorMessage } from '@/domain';

import { conversationStrings as t } from './strings';

export type StartPhase =
  | { readonly kind: 'working'; readonly step: 'resuming' | 'starting' }
  | { readonly kind: 'not_configured'; readonly message: string }
  | { readonly kind: 'error'; readonly message: string }
  | { readonly kind: 'cancelled' }
  | { readonly kind: 'done'; readonly conversationId: string; readonly resumed: boolean };

/**
 * Start-or-resume: resumes the agent's active conversation, otherwise checks
 * that an AI provider is configured and starts a new one (the opening message
 * is generated and persisted by ConversationService).
 */
export function useStartConversation(agentId: string | undefined) {
  const services = useAppServices();
  const [phase, setPhase] = useState<StartPhase>({ kind: 'working', step: 'resuming' });
  const controller = useRef<AbortController | null>(null);
  const started = useRef(false);

  const run = useCallback(async () => {
    if (!agentId) {
      setPhase({ kind: 'error', message: t.missingAgent });
      return;
    }
    const abort = new AbortController();
    controller.current = abort;
    setPhase({ kind: 'working', step: 'resuming' });
    try {
      const resumed = await services.conversations.resumeActive(agentId);
      if (abort.signal.aborted) return;
      if (resumed) {
        setPhase({ kind: 'done', conversationId: resumed.conversation.id, resumed: true });
        return;
      }
      const agent = await services.repos.agents.get(agentId);
      if (!agent) {
        setPhase({ kind: 'error', message: t.missingAgent });
        return;
      }
      // Fail fast with a clear call to action instead of an empty failed chat.
      await services.resolveProvider(agent);
      if (abort.signal.aborted) return;
      setPhase({ kind: 'working', step: 'starting' });
      const result = await services.conversations.start(agentId, { signal: abort.signal });
      services.notifyDataChanged();
      setPhase(
        abort.signal.aborted
          ? { kind: 'cancelled' }
          : { kind: 'done', conversationId: result.conversation.id, resumed: false },
      );
    } catch (error) {
      if (abort.signal.aborted) {
        setPhase({ kind: 'cancelled' });
      } else if (error instanceof AiError && error.code === 'not_configured') {
        setPhase({ kind: 'not_configured', message: error.message });
      } else {
        setPhase({ kind: 'error', message: errorMessage(error) });
      }
    }
  }, [agentId, services]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void run();
  }, [run]);

  const cancel = useCallback(() => {
    controller.current?.abort();
    setPhase({ kind: 'cancelled' });
  }, []);

  return { phase, retry: run, cancel };
}
