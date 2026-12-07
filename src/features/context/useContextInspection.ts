import { useServiceQuery } from '@/app-services';
import type { ContextInspection } from '@/domain';

/** Inspection of the context for a running conversation, or a preview for the agent's next one. */
export function useContextInspection(agentId: string, conversationId?: string) {
  return useServiceQuery<ContextInspection>(
    async ({ conversations }) =>
      (conversationId ? await conversations.inspectContext(conversationId) : await conversations.previewContext(agentId)).inspection,
    [agentId, conversationId ?? null],
  );
}
