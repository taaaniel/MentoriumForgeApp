import { useLocalSearchParams } from 'expo-router';

import { ChatScreen } from '@/features/conversation/ChatScreen';

export default function ConversationRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ChatScreen key={id} conversationId={String(id)} />;
}
