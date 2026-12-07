import { useLocalSearchParams } from 'expo-router';

import { ContextInspectorScreen } from '@/features/context/ContextInspectorScreen';

export default function ContextRoute() {
  const { agentId, conversationId } = useLocalSearchParams<{ agentId: string; conversationId?: string }>();
  return (
    <ContextInspectorScreen
      agentId={String(agentId)}
      conversationId={typeof conversationId === 'string' && conversationId ? conversationId : undefined}
    />
  );
}
