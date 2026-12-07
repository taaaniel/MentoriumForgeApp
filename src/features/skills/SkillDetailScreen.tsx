import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';

import { Badge, Button, Checkbox, ErrorMessage, IconButton, Input, ListItem, Skeleton, Switch, useTheme } from '@/design-system';
import type { AppSkill } from '@/domain';

import { Notice, PageHeading, SettingsScreen, SettingsSection } from '../settings/components/SettingsLayout';
import { getSettingsLayoutStyles } from '../settings/components/SettingsLayout.styles';
import { settingsStrings } from '../settings/strings';
import { skillStrings } from './strings';
import { draftFromSkill, type SkillDraft, type SkillDraftErrors } from './skillForm';
import { useSkillDetail } from './useSkillDetail';

const t = skillStrings.detail;

export interface SkillDetailScreenProps {
  readonly skillId: string;
}

/**
 * /settings/skills/[id] — PENDING DESIGN (no Figma frame). Edit creates a new
 * version (repos.skills.update); old versions are read-only. Nothing from a skill
 * is executed — instructions are shown as plain text.
 */
export function SkillDetailScreen({ skillId }: SkillDetailScreenProps) {
  const vm = useSkillDetail(skillId);
  const styles = getSettingsLayoutStyles(useTheme());
  const [openVersion, setOpenVersion] = useState<number | null>(null);
  const { skill } = vm;

  if (vm.loading) return <SettingsScreen><Skeleton fullWidth /></SettingsScreen>;
  if (vm.loadError || vm.notFound || !skill) {
    return (
      <SettingsScreen>
        <ErrorMessage title={t.notFound} description={vm.loadError ?? undefined} action={{ label: settingsStrings.common.retry, onPress: vm.reload }} />
      </SettingsScreen>
    );
  }

  const confirmDelete = () =>
    Alert.alert(t.deleteConfirmTitle, t.deleteConfirmMessage(skill.name), [
      { text: t.cancel, style: 'cancel' },
      {
        text: settingsStrings.common.delete,
        style: 'destructive',
        onPress: async () => {
          if (await vm.remove()) router.back();
        },
      },
    ]);

  return (
    <SettingsScreen testID="skill-detail-screen">
      <PageHeading eyebrow={`${skill.slug} · v${skill.version}`.toUpperCase()} title={skill.name} description={skill.description} />
      {skill.builtIn ? <Badge label={skillStrings.list.builtIn} /> : null}
      <Switch label={t.active} value={skill.isActive} onChange={(v) => void vm.setActive(v)} fullWidth testID="skill-active" />
      {skill.builtIn ? <Notice message={t.builtInNote} /> : null}

      <SkillEditor key={`${skill.id}@${skill.version}`} skill={skill} busy={vm.busy === 'save'} onSave={vm.save} />
      <Notice message={vm.notice?.message} tone={vm.notice?.tone} testID="skill-notice" />

      <SettingsSection title={t.agentsTitle}>
        {vm.agents.length === 0 ? <Notice message={t.agentsEmpty} /> : null}
        {vm.agents.map((agent) => (
          <Checkbox
            key={agent.id}
            label={agent.name}
            checked={agent.skillIds.includes(skill.id)}
            disabled={vm.busy === `agent-${agent.id}`}
            onChange={(checked) => void vm.toggleAgent(agent, checked)}
            fullWidth
            testID={`skill-agent-${agent.id}`}
          />
        ))}
      </SettingsSection>

      <SettingsSection title={t.historyTitle} variant="plain">
        {vm.history.map((version, index) => (
          <ListItem
            key={version.version}
            title={t.version(version.version, index === 0)}
            description={version.updatedAt.slice(0, 16).replace('T', ' ')}
            selected={openVersion === version.version}
            onPress={() => setOpenVersion(openVersion === version.version ? null : version.version)}
            accessibilityHint={openVersion === version.version ? t.hideVersion : t.showVersion}
            testID={`skill-version-${version.version}`}
          />
        )).flatMap((node, index) => {
          const version = vm.history[index];
          return openVersion === version.version
            ? [
                node,
                <SettingsSection key={`v-${version.version}`} title={version.name} description={version.description}>
                  <Text style={styles.code} selectable testID={`skill-version-${version.version}-body`}>
                    {version.instructions}
                  </Text>
                </SettingsSection>,
              ]
            : [node];
        })}
      </SettingsSection>

      <Button label={t.export} kind="outline" fullWidth showArrow={false} loading={vm.busy === 'export'} onPress={vm.exportSkill} testID="skill-export" />
      {!skill.builtIn ? (
        <Button label={t.delete} kind="destructive" fullWidth showArrow={false} loading={vm.busy === 'delete'} onPress={confirmDelete} testID="skill-delete" />
      ) : null}
    </SettingsScreen>
  );
}

interface SkillEditorProps {
  readonly skill: AppSkill;
  readonly busy: boolean;
  readonly onSave: (draft: SkillDraft) => Promise<SkillDraftErrors>;
}

/** Edit form; remounted per version (key) so its draft always starts from the saved skill. */
function SkillEditor({ skill, busy, onSave }: SkillEditorProps) {
  const styles = getSettingsLayoutStyles(useTheme());
  const [draft, setDraft] = useState<SkillDraft>(() => draftFromSkill(skill));
  const [errors, setErrors] = useState<SkillDraftErrors>({});
  const update = (patch: Partial<SkillDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const setRow = (index: number, patch: Partial<{ key: string; value: string }>) =>
    setDraft((d) => ({ ...d, metadata: d.metadata.map((row, i) => (i === index ? { ...row, ...patch } : row)) }));

  return (
    <>
    <SettingsSection title={t.editTitle}>
      <Input label={t.name} value={draft.name} onChangeText={(name) => update({ name })} status={errors.name ? 'error' : 'default'} helperText={errors.name} testID="skill-name" />
      <Input
        label={t.description}
        value={draft.description}
        onChangeText={(description) => update({ description })}
        multiline
        status={errors.description ? 'error' : 'default'}
        helperText={errors.description}
        testID="skill-description"
      />
      <Input
        label={t.instructions}
        value={draft.instructions}
        onChangeText={(instructions) => update({ instructions })}
        multiline
        autoCapitalize="none"
        status={errors.instructions ? 'error' : 'default'}
        helperText={errors.instructions}
        testID="skill-instructions"
      />
    </SettingsSection>

    <SettingsSection title={t.metadataTitle}>
      {draft.metadata.map((row, index) => (
        <View key={index} style={styles.column}>
          <Input label={t.metadataKey} value={row.key} onChangeText={(key) => setRow(index, { key })} autoCapitalize="none" autoCorrect={false} testID={`skill-meta-key-${index}`} />
          <Input label={t.metadataValue} value={row.value} onChangeText={(value) => setRow(index, { value })} testID={`skill-meta-value-${index}`} />
          <IconButton
            icon="x"
            kind="outline"
            tone="error"
            accessibilityLabel={t.removeMetadata(row.key)}
            onPress={() => update({ metadata: draft.metadata.filter((_, i) => i !== index) })}
          />
        </View>
      ))}
      <Notice message={errors.metadata} tone="error" />
      <Button label={t.addMetadata} kind="outline" showArrow={false} onPress={() => update({ metadata: [...draft.metadata, { key: '', value: '' }] })} testID="skill-meta-add" />
    </SettingsSection>

    <Button label={t.save} fullWidth loading={busy} onPress={async () => setErrors(await onSave(draft))} testID="skill-save" />

    </>
  );
}
