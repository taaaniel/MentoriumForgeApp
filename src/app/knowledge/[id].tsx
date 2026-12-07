import { useLocalSearchParams } from 'expo-router';

import { TopicDetailScreen } from '@/features/knowledge';

export default function KnowledgeTopicRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <TopicDetailScreen topicId={id} />;
}
