import { Redirect } from 'expo-router';

import { useServiceQuery } from '@/app-services';
import { BootSplash, resolveStartRoute } from '@/features/shell';

/** `/` → onboarding until it is completed, then the tabs. */
export default function StartRedirect() {
  const { data: profile, loading } = useServiceQuery((s) => s.repos.profile.get());
  if (loading && profile === undefined) return <BootSplash />;
  return <Redirect href={resolveStartRoute(profile)} />;
}
