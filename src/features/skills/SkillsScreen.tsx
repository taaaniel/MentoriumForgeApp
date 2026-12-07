import { router } from 'expo-router';

import { Button, EmptyState, ErrorMessage, SettingsItem, Skeleton, Switch } from '@/design-system';

import { Notice, PageHeading, SettingsScreen, SettingsSection, WrapRow } from '../settings/components/SettingsLayout';
import { settingsRoutes } from '../settings/routes';
import { settingsStrings } from '../settings/strings';
import { skillStrings } from './strings';
import { useSkills } from './useSkills';

const t = skillStrings.list;
const ti = skillStrings.import;

/**
 * /settings/skills. Figma Settings 4:23840 has a "Moje skille" row but no skills
 * screen: PENDING DESIGN. Each skill is a SettingsItem (4:23016) whose trailing
 * control holds the active Switch and an "Otwórz" button (both separately
 * focusable); built-in / version / state are in the eyebrow text.
 */
export function SkillsScreen() {
  const vm = useSkills();
  return (
    <SettingsScreen testID="skills-screen">
      <PageHeading eyebrow={t.eyebrow} title={t.title} description={t.description} />
      <Button
        label={ti.button}
        kind="outline"
        showArrow={false}
        fullWidth
        loading={vm.busy === 'import' && vm.importState.status === 'idle'}
        onPress={vm.pickImport}
        testID="skills-import"
      />
      <Notice message={ti.safety} />

      {vm.importState.status === 'preview' ? (
        <SettingsSection title={ti.previewTitle(vm.importState.skill.name)} description={vm.importState.skill.description} testID="skills-import-preview">
          {vm.importState.skill.warnings.length > 0 ? (
            <>
              <Notice message={ti.warningsTitle} />
              {vm.importState.skill.warnings.map((w) => (
                <Notice key={w} message={`• ${w}`} tone="error" />
              ))}
            </>
          ) : null}
          <WrapRow>
            <Button label={ti.confirm} showArrow={false} loading={vm.busy === 'import'} onPress={vm.confirmImport} testID="skills-import-confirm" />
            <Button label={ti.cancel} kind="ghost" showArrow={false} onPress={vm.cancelImport} />
          </WrapRow>
        </SettingsSection>
      ) : null}
      {vm.importState.status === 'invalid' ? (
        <ErrorMessage
          title={ti.errorsTitle}
          description={vm.importState.errors.join('\n')}
          action={{ label: ti.cancel, onPress: vm.cancelImport }}
          testID="skills-import-errors"
        />
      ) : null}
      <Notice message={vm.notice?.message} tone={vm.notice?.tone} testID="skills-notice" />

      {vm.loadError ? (
        <ErrorMessage title={t.loadError} description={vm.loadError} action={{ label: settingsStrings.common.retry, onPress: vm.reload }} />
      ) : null}
      {vm.loading ? <Skeleton fullWidth /> : null}
      {vm.skills && vm.skills.length === 0 ? <EmptyState title={t.emptyTitle} description={t.emptyDescription} /> : null}
      {vm.skills?.map((skill) => (
        <SettingsItem
          key={skill.id}
          eyebrow={t.rowEyebrow(skill.builtIn, skill.version, skill.isActive)}
          title={skill.name}
          description={skill.description}
          testID={`skill-${skill.id}`}
          control={
            <WrapRow>
              <Switch
                value={skill.isActive}
                accessibilityLabel={t.activeLabel(skill.name)}
                disabled={vm.busy === skill.id}
                onChange={(value) => void vm.setActive(skill, value)}
                testID={`skill-${skill.id}-active`}
              />
              <Button
                label={t.open}
                kind="ghost"
                size="small"
                accessibilityLabel={t.openLabel(skill.name)}
                onPress={() => router.push(settingsRoutes.skill(skill.id))}
                testID={`skill-${skill.id}-open`}
              />
            </WrapRow>
          }
        />
      ))}
    </SettingsScreen>
  );
}
