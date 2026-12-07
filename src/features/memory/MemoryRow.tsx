import { useState } from 'react';
import { Alert } from 'react-native';

import { Button, Chip, Input } from '@/design-system';
import { MemoryItem, type MemoryItemAction, type MemoryItemBadge } from '@/design-system/components/organisms/MemoryItem';
import type { MemoryEdit, MemoryItem as MemoryEntity } from '@/domain';

import { WrapRow } from '../settings/components/SettingsLayout';
import { memoryStrings as t } from './strings';

export interface MemoryRowProps {
  readonly item: MemoryEntity;
  readonly agentName: string | null;
  readonly busy: boolean;
  readonly onPin: () => void;
  readonly onLock: () => void;
  readonly onEdit: (patch: MemoryEdit) => Promise<boolean>;
  readonly onDelete: () => void;
  readonly onApprove: (edits?: MemoryEdit) => Promise<boolean>;
  readonly onReject: () => void;
}

export function memoryEyebrow(item: MemoryEntity, agentName: string | null): string {
  const origin = item.status === 'proposed' ? t.origin.proposal : item.source === 'ai' ? t.origin.ai : t.origin.user;
  const scope =
    item.scope === 'agent' ? t.agentScope(agentName ?? t.unknownAgent) : t.scopes[item.scope].toLowerCase();
  return `${origin} · ${scope}`;
}

export function memoryBadges(item: MemoryEntity): MemoryItemBadge[] {
  const badges: MemoryItemBadge[] = [];
  if (item.status === 'proposed') badges.push({ label: t.statuses.proposed, status: 'warning' });
  else if (item.status === 'active') badges.push({ label: t.statuses.active, status: 'success' });
  else badges.push({ label: t.statuses[item.status], status: 'offline' });
  if (item.pinned) badges.push({ label: t.badges.pinned });
  if (item.locked) badges.push({ label: t.badges.locked });
  badges.push({ label: t.badges.importance(item.importance) });
  if (item.occurrences > 1) badges.push({ label: t.badges.occurrences(item.occurrences) });
  return badges;
}

/** One memory entry: MemoryItem organism + actions + inline editor. */
export function MemoryRow({ item, agentName, busy, onPin, onLock, onEdit, onDelete, onApprove, onReject }: MemoryRowProps) {
  const [editing, setEditing] = useState(false);
  const [content, setContent] = useState(item.content);
  const [importance, setImportance] = useState(item.importance);
  const proposed = item.status === 'proposed';
  const named = (label: string) => t.actions.named(label, item.content);

  const startEdit = () => {
    setContent(item.content);
    setImportance(item.importance);
    setEditing(true);
  };

  const confirmDelete = () =>
    Alert.alert(t.confirmDelete.title, t.confirmDelete.message, [
      { text: t.confirmDelete.cancel, style: 'cancel' },
      { text: t.confirmDelete.confirm, style: 'destructive', onPress: onDelete },
    ]);

  const saveEdit = async () => {
    const patch: MemoryEdit = { content, importance };
    const ok = proposed ? await onApprove(patch) : await onEdit(patch);
    if (ok) setEditing(false);
  };

  const actions: MemoryItemAction[] = proposed
    ? [
        { key: 'approve', label: t.actions.approve, kind: 'primary', onPress: () => void onApprove(), accessibilityLabel: named(t.actions.approve) },
        { key: 'reject', label: t.actions.reject, kind: 'outline', onPress: onReject, accessibilityLabel: named(t.actions.reject) },
        { key: 'edit', label: t.actions.edit, onPress: startEdit, accessibilityLabel: named(t.actions.edit) },
      ]
    : [
        ...(item.status === 'active'
          ? ([
              {
                key: 'pin',
                label: item.pinned ? t.actions.unpin : t.actions.pin,
                onPress: onPin,
                accessibilityLabel: named(item.pinned ? t.actions.unpin : t.actions.pin),
              },
              {
                key: 'lock',
                label: item.locked ? t.actions.unlock : t.actions.lock,
                onPress: onLock,
                accessibilityLabel: named(item.locked ? t.actions.unlock : t.actions.lock),
              },
              { key: 'edit', label: t.actions.edit, onPress: startEdit, accessibilityLabel: named(t.actions.edit) },
            ] satisfies MemoryItemAction[])
          : []),
        { key: 'delete', label: t.actions.delete, kind: 'destructive', onPress: confirmDelete, accessibilityLabel: named(t.actions.delete) },
      ];

  return (
    <MemoryItem
      testID={`memory-${item.id}`}
      eyebrow={memoryEyebrow(item, agentName)}
      title={t.kinds[item.kind]}
      description={item.content}
      badges={memoryBadges(item)}
      actions={actions.map((a) => ({ ...a, disabled: busy }))}
      editor={
        editing ? (
          <>
            <Input label={t.form.content} value={content} onChangeText={setContent} multiline testID={`memory-${item.id}-content`} />
            <WrapRow>
              {[1, 2, 3, 4, 5].map((n) => (
                <Chip
                  key={n}
                  label={String(n)}
                  accessibilityLabel={t.badges.importance(n)}
                  selected={importance === n}
                  onPress={() => setImportance(n)}
                />
              ))}
            </WrapRow>
            <WrapRow>
              <Button
                label={proposed ? t.actions.approveEdited : t.actions.save}
                size="small"
                showArrow={false}
                loading={busy}
                disabled={!content.trim()}
                onPress={saveEdit}
                testID={`memory-${item.id}-save`}
              />
              <Button label={t.actions.cancel} kind="ghost" size="small" showArrow={false} onPress={() => setEditing(false)} />
            </WrapRow>
          </>
        ) : undefined
      }
    />
  );
}
