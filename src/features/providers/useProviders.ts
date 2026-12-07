import { useServiceQuery } from '@/app-services';

/** Providers list: default first, then by name. */
export function useProviders() {
  return useServiceQuery(async ({ repos }) => {
    const list = await repos.providers.list();
    return [...list].sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || a.name.localeCompare(b.name, 'pl'));
  });
}
