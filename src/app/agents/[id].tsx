import { useLocalSearchParams } from 'expo-router';

import { AgentEditorScreen } from '@/features/agents/AgentEditorScreen';

export default function EditAgentRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AgentEditorScreen key={id} agentId={String(id)} />;
}
