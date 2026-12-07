import { useState } from 'react';

import { Button, Chip, Input, RadioButton } from '@/design-system';
import type { Agent, MemoryKind, NewMemoryInput } from '@/domain';

import { Notice, SettingsSection, WrapRow } from '../settings/components/SettingsLayout';
import { memoryStrings as t } from './strings';

const KINDS = Object.keys(t.kinds) as MemoryKind[];

export interface NewMemoryFormProps {
  readonly agents: readonly Agent[];
  readonly busy: boolean;
  readonly onSubmit: (input: NewMemoryInput) => Promise<boolean>;
  readonly onCancel: () => void;
}

/** "Add memory" card — PENDING DESIGN (composed from Input, Chip, RadioButton, Button). */
export function NewMemoryForm({ agents, busy, onSubmit, onCancel }: NewMemoryFormProps) {
  const [kind, setKind] = useState<MemoryKind>('fact');
  const [scope, setScope] = useState<'global' | 'agent'>('global');
  const [agentId, setAgentId] = useState<string | null>(agents[0]?.id ?? null);
  const [importance, setImportance] = useState(3);
  const [content, setContent] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!content.trim()) return setError(t.form.contentRequired);
    if (scope === 'agent' && !agentId) return setError(t.form.agentRequired);
    setError(null);
    await onSubmit({ kind, scope, agentId: scope === 'agent' ? agentId : null, importance, content });
  };

  return (
    <SettingsSection title={t.form.title} testID="memory-new-form">
      <Input
        label={t.form.content}
        value={content}
        onChangeText={setContent}
        multiline
        status={error === t.form.contentRequired ? 'error' : 'default'}
        helperText={error === t.form.contentRequired ? error : undefined}
        testID="memory-new-content"
      />
      <Notice message={t.form.kind} />
      <WrapRow>
        {KINDS.map((k) => (
          <Chip key={k} label={t.kinds[k]} selected={kind === k} onPress={() => setKind(k)} testID={`memory-new-kind-${k}`} />
        ))}
      </WrapRow>
      <Notice message={t.form.scope} />
      <RadioButton label={t.scopes.global} selected={scope === 'global'} onChange={() => setScope('global')} fullWidth />
      <RadioButton
        label={t.scopes.agent}
        selected={scope === 'agent'}
        onChange={() => setScope('agent')}
        disabled={agents.length === 0}
        fullWidth
        testID="memory-new-scope-agent"
      />
      {scope === 'agent' ? (
        <WrapRow>
          {agents.map((a) => (
            <Chip key={a.id} label={a.name} selected={agentId === a.id} onPress={() => setAgentId(a.id)} />
          ))}
        </WrapRow>
      ) : null}
      <Notice message={t.form.importance} />
      <WrapRow>
        {[1, 2, 3, 4, 5].map((n) => (
          <Chip key={n} label={String(n)} accessibilityLabel={t.badges.importance(n)} selected={importance === n} onPress={() => setImportance(n)} />
        ))}
      </WrapRow>
      <Notice message={error === t.form.agentRequired ? error : null} tone="error" />
      <WrapRow>
        <Button label={t.form.add} showArrow={false} loading={busy} onPress={submit} testID="memory-new-submit" />
        <Button label={t.actions.cancel} kind="ghost" showArrow={false} onPress={onCancel} />
      </WrapRow>
    </SettingsSection>
  );
}
