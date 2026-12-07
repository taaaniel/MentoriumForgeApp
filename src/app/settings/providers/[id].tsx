import { useLocalSearchParams } from 'expo-router';

import { ProviderEditScreen } from '@/features/providers/ProviderEditScreen';

export default function ProviderRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ProviderEditScreen providerId={id ?? null} />;
}
