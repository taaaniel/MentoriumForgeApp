import { useState } from 'react';

import { Button, Chip, EmptyState, ErrorMessage, Input, Skeleton } from '@/design-system';
import type { MemoryItem as MemoryEntity, MemoryKind } from '@/domain';

import { Notice, PageHeading, SettingsScreen, SettingsSection, WrapRow } from '../settings/components/SettingsLayout';
import { settingsStrings } from '../settings/strings';
import { MemoryRow } from './MemoryRow';
import { NewMemoryForm } from './NewMemoryForm';
import { memoryStrings as t } from './strings';
import { useMemoryScreen, type ListStatus, type ScopeFilter } from './useMemoryScreen';

const KINDS = Object.keys(t.kinds) as MemoryKind[];
const STATUSES: readonly ListStatus[] = ['active', 'proposed', 'archived'];
const SCOPES: readonly ScopeFilter[] = ['all', 'global', 'agent'];

/**
 * /settings/memory. Figma page 15 (4:17) has no memory-management frame yet
 * ("Remaining design scope"): PENDING DESIGN. Built from MemoryItem (4:23004,
 * handoff 4:25365), Chip filters (4:22966), Input search (4:22884), EmptyState.
 */
export function MemoryScreen() {
  const vm = useMemoryScreen();
  const [adding, setAdding] = useState(false);
  const { filters } = vm;

  const renderRow = (item: MemoryEntity) => (
    <MemoryRow
      key={item.id}
      item={item}
      agentName={item.agentId ? vm.agentNames.get(item.agentId) ?? null : null}
      busy={vm.busyId === item.id}
      onPin={() => void vm.pin(item)}
      onLock={() => void vm.lock(item)}
      onEdit={(patch) => vm.edit(item.id, patch)}
      onDelete={() => void vm.remove(item.id)}
      onApprove={(edits) => vm.approve(item.id, edits)}
      onReject={() => void vm.reject(item.id)}
    />
  );

  return (
    <SettingsScreen testID="memory-screen">
      <PageHeading eyebrow={t.eyebrow} title={t.title} description={t.description} />

      {adding ? (
        <NewMemoryForm
          agents={vm.activeAgents}
          busy={vm.busyId === 'new'}
          onCancel={() => setAdding(false)}
          onSubmit={async (input) => {
            const ok = await vm.add(input);
            if (ok) setAdding(false);
            return ok;
          }}
        />
      ) : (
        <Button label={t.form.openAdd} kind="outline" showArrow={false} fullWidth onPress={() => setAdding(true)} testID="memory-open-add" />
      )}

      <Input
        label={t.filters.search}
        value={filters.search}
        onChangeText={(search) => vm.setFilters({ search })}
        autoCorrect={false}
        returnKeyType="search"
        testID="memory-search"
      />
      <Notice message={t.filters.statusTitle} />
      <WrapRow>
        {STATUSES.map((s) => (
          <Chip key={s} label={t.statuses[s]} selected={filters.status === s} onPress={() => vm.setFilters({ status: s })} testID={`memory-status-${s}`} />
        ))}
      </WrapRow>
      <Notice message={t.filters.scopeTitle} />
      <WrapRow>
        {SCOPES.map((s) => (
          <Chip
            key={s}
            label={s === 'all' ? t.filters.scopeAll : t.scopes[s]}
            selected={filters.scope === s}
            onPress={() => vm.setFilters({ scope: s, agentId: null })}
            testID={`memory-scope-${s}`}
          />
        ))}
      </WrapRow>
      {filters.scope === 'agent' ? (
        <WrapRow>
          {vm.activeAgents.map((a) => (
            <Chip
              key={a.id}
              label={a.name}
              selected={filters.agentId === a.id}
              onPress={() => vm.setFilters({ agentId: filters.agentId === a.id ? null : a.id })}
            />
          ))}
        </WrapRow>
      ) : null}
      <Notice message={t.filters.kindTitle} />
      <WrapRow>
        <Chip label={t.filters.kindAll} selected={filters.kind === 'all'} onPress={() => vm.setFilters({ kind: 'all' })} />
        {KINDS.map((k) => (
          <Chip key={k} label={t.kinds[k]} selected={filters.kind === k} onPress={() => vm.setFilters({ kind: k })} testID={`memory-kind-${k}`} />
        ))}
      </WrapRow>

      <Notice message={vm.error} tone="error" testID="memory-error" />
      {vm.loadError ? (
        <ErrorMessage title={t.loadError} description={vm.loadError} action={{ label: settingsStrings.common.retry, onPress: vm.reload }} />
      ) : null}
      {vm.loading ? <Skeleton fullWidth /> : null}

      {vm.data && vm.data.pending.length > 0 ? (
        <SettingsSection variant="plain" title={t.pendingTitle(vm.data.pending.length)} description={t.pendingDescription} testID="memory-pending">
          {vm.data.pending.map(renderRow)}
        </SettingsSection>
      ) : null}

      {vm.data ? (
        <SettingsSection variant="plain" title={`${t.listTitle} · ${t.statuses[filters.status]}`}>
          {vm.data.items.length === 0 ? <EmptyState title={t.emptyTitle} description={t.emptyDescription} /> : vm.data.items.map(renderRow)}
        </SettingsSection>
      ) : null}
    </SettingsScreen>
  );
}
