import type { ReactNode } from 'react';

import { useServiceQuery } from '@/app-services';
import { ThemeProvider } from '@/design-system';

/**
 * Applies the theme preference stored in the local profile (light / dark / system).
 * Re-reads on every dataVersion change, so Settings → Profile takes effect at once.
 * Until the profile loads (or when there is none) the OS setting applies.
 */
export function StoredThemeProvider({ children }: { readonly children: ReactNode }) {
  const { data: profile } = useServiceQuery((s) => s.repos.profile.get());
  return <ThemeProvider preference={profile?.themePreference ?? 'system'}>{children}</ThemeProvider>;
}
