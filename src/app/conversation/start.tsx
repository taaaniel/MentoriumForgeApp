import { useLocalSearchParams } from 'expo-router';

import { StartConversationScreen } from '@/features/conversation/StartConversationScreen';

export default function StartConversationRoute() {
  const { agentId } = useLocalSearchParams<{ agentId?: string }>();
  return <StartConversationScreen agentId={typeof agentId === 'string' ? agentId : undefined} />;
}
