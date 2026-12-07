import { useLocalSearchParams } from 'expo-router';

import { SkillDetailScreen } from '@/features/skills/SkillDetailScreen';

export default function SkillRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SkillDetailScreen skillId={id ?? ''} />;
}
