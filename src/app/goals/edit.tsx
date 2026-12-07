import { useLocalSearchParams } from 'expo-router';

import { GoalEditorScreen } from '@/features/planning';

export default function GoalEditRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <GoalEditorScreen goalId={id} />;
}
