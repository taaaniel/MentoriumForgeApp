import { useLocalSearchParams } from 'expo-router';

import { FeedbackScreen } from '@/features/feedback/FeedbackScreen';

export default function FeedbackRoute() {
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();
  return <FeedbackScreen key={conversationId} conversationId={String(conversationId)} />;
}
