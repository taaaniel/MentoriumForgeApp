import Constants from 'expo-constants';

import { useServiceQuery, type AppServices } from '@/app-services';

export interface MoreSummary {
  readonly displayName: string | null;
  readonly providerCount: number;
  readonly defaultProviderName: string | null;
  readonly activeMemory: number;
  readonly proposedMemory: number;
  readonly skillCount: number;
  readonly activeSkillCount: number;
}

export async function loadMoreSummary({ repos }: AppServices): Promise<MoreSummary> {
  const [profile, providers, memory, skills] = await Promise.all([
    repos.profile.get(),
    repos.providers.list(),
    repos.memory.list({ statuses: ['active', 'proposed'] }),
    repos.skills.list(),
  ]);
  return {
    displayName: profile?.displayName.trim() || null,
    providerCount: providers.length,
    defaultProviderName: providers.find((p) => p.isDefault)?.name ?? null,
    activeMemory: memory.filter((m) => m.status === 'active').length,
    proposedMemory: memory.filter((m) => m.status === 'proposed').length,
    skillCount: skills.length,
    activeSkillCount: skills.filter((s) => s.isActive).length,
  };
}

export function appVersion(): string {
  return Constants.expoConfig?.version ?? '—';
}

/** View-model of the More tab (Figma More 4:23563). */
export function useMoreSummary() {
  return useServiceQuery(loadMoreSummary);
}
