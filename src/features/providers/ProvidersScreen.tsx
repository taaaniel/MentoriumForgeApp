import { router } from 'expo-router';

import { providerLabel } from '@/ai';
import { Button, EmptyState, ErrorMessage, ListItem, Skeleton } from '@/design-system';

import { PageHeading, SettingsScreen } from '../settings/components/SettingsLayout';
import { settingsRoutes } from '../settings/routes';
import { settingsStrings } from '../settings/strings';
import { providerStrings } from './strings';
import { useProviders } from './useProviders';

const t = providerStrings.list;

/**
 * /settings/providers — list of AI providers. PENDING DESIGN: no Figma frame for
 * this list; built from ListItem (4:23032) + page heading (More 4:23595).
 * The default provider is marked in the eyebrow text ("DOMYŚLNY · …"), not by colour.
 */
export function ProvidersScreen() {
  const { data, error, loading, reload } = useProviders();
  return (
    <SettingsScreen testID="providers-screen">
      <PageHeading eyebrow={t.eyebrow} title={t.title} description={t.description} />
      {error ? (
        <ErrorMessage title={t.loadError} description={error} action={{ label: settingsStrings.common.retry, onPress: reload }} />
      ) : null}
      {loading && !data ? <Skeleton fullWidth /> : null}
      {data && data.length === 0 ? (
        <EmptyState
          title={t.emptyTitle}
          description={t.emptyDescription}
          action={{ label: t.add, onPress: () => router.push(settingsRoutes.newProvider) }}
        />
      ) : null}
      {data?.map((provider) => (
        <ListItem
          key={provider.id}
          eyebrow={provider.isDefault ? t.defaultEyebrow(providerLabel(provider.kind)) : providerLabel(provider.kind)}
          title={provider.name}
          description={`${provider.defaultModel || t.noModel} · ${provider.baseUrl}`}
          showChevron
          onPress={() => router.push(settingsRoutes.provider(provider.id))}
          testID={`provider-${provider.id}`}
        />
      ))}
      {data && data.length > 0 ? (
        <Button label={t.add} kind="outline" onPress={() => router.push(settingsRoutes.newProvider)} fullWidth />
      ) : null}
    </SettingsScreen>
  );
}
