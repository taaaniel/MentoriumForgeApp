import { useLocalSearchParams } from 'expo-router';

import { HabitEditorScreen } from '@/features/planning';

export default function HabitEditRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <HabitEditorScreen habitId={id} />;
}
