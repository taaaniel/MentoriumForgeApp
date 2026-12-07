import { useState } from 'react';

import { Button, Chip, ErrorMessage, Input, RadioButton, Skeleton } from '@/design-system';
import type { AppLocale, ThemePreference } from '@/domain';

import { Notice, PageHeading, SettingsScreen, SettingsSection, WrapRow } from '../settings/components/SettingsLayout';
import { settingsStrings } from '../settings/strings';
import { profileStrings as t } from './strings';
import { toggleGoal, useProfileSettings, validateDisplayName } from './useProfileSettings';

const LOCALES: readonly AppLocale[] = ['pl', 'en'];
const THEMES: readonly ThemePreference[] = ['system', 'light', 'dark'];

/**
 * /settings/profile — Figma Preferences (PL/EN + light/dark) 38:3919: option cards
 * "Język aplikacji" and "Motyw" + footnote. Options are RadioButton rows
 * (4:22909) instead of the Figma flag/sun/moon tiles (glyphs not in the registry —
 * pending assets). "System" theme and the name/goals cards are PENDING DESIGN.
 * UI copy stays Polish; the language choice is only stored in profile.locale.
 */
export function ProfileScreen() {
  const vm = useProfileSettings();
  const [goal, setGoal] = useState('');

  if (vm.loading) return <SettingsScreen><Skeleton fullWidth /></SettingsScreen>;
  if (vm.loadError) {
    return (
      <SettingsScreen>
        <ErrorMessage title={t.loadError} description={vm.loadError} action={{ label: settingsStrings.common.retry, onPress: vm.reload }} />
      </SettingsScreen>
    );
  }

  const locale = vm.profile?.locale ?? 'pl';
  const theme = vm.profile?.themePreference ?? 'system';
  const goals = vm.profile?.learningGoals ?? [];
  const goalOptions = [...t.goalPresets, ...goals.filter((g) => !t.goalPresets.some((p) => p.toLowerCase() === g.toLowerCase()))];

  const addGoal = async () => {
    if (!goal.trim()) return;
    if (!goals.some((g) => g.toLowerCase() === goal.trim().toLowerCase())) {
      if (await vm.setGoals(toggleGoal(goals, goal))) setGoal('');
    } else setGoal('');
  };

  return (
    <SettingsScreen testID="profile-screen">
      <PageHeading title={t.title} description={t.description} />

      <SettingsSection title={t.localeTitle}>
        {LOCALES.map((l) => (
          <RadioButton
            key={l}
            label={t.locales[l]}
            selected={locale === l}
            fullWidth
            onChange={() => vm.setLocale(l)}
            testID={`profile-locale-${l}`}
          />
        ))}
      </SettingsSection>

      <SettingsSection title={t.themeTitle}>
        {THEMES.map((value) => (
          <RadioButton
            key={value}
            label={t.themes[value]}
            selected={theme === value}
            fullWidth
            onChange={() => vm.setTheme(value)}
            testID={`profile-theme-${value}`}
          />
        ))}
      </SettingsSection>
      <Notice message={t.footnote} />

      <NameCard key={vm.profile?.id ?? 'new'} initialName={vm.profile?.displayName ?? ''} saving={vm.saving} onSave={vm.setDisplayName} />

      <SettingsSection title={t.goalsTitle} description={t.goalsDescription}>
        <WrapRow>
          {goalOptions.map((g) => (
            <Chip
              key={g}
              label={g}
              selected={goals.some((x) => x.toLowerCase() === g.toLowerCase())}
              onPress={() => vm.setGoals(toggleGoal(goals, g))}
              testID={`profile-goal-${g}`}
            />
          ))}
        </WrapRow>
        <Input label={t.goalLabel} value={goal} onChangeText={setGoal} onSubmitEditing={addGoal} returnKeyType="done" testID="profile-goal-input" />
        <Button label={t.addGoal} kind="outline" showArrow={false} disabled={!goal.trim()} onPress={addGoal} testID="profile-add-goal" />
      </SettingsSection>

      <Notice message={vm.error} tone="error" />
    </SettingsScreen>
  );
}

interface NameCardProps {
  readonly initialName: string;
  readonly saving: boolean;
  readonly onSave: (name: string) => Promise<boolean>;
}

/** Display-name editor; keyed by profile id so it starts from the stored name. */
function NameCard({ initialName, saving, onSave }: NameCardProps) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const save = async () => {
    const found = validateDisplayName(name);
    setError(found);
    setSaved(false);
    if (!found) setSaved(await onSave(name));
  };

  return (
    <SettingsSection title={t.nameTitle}>
      <Input
        label={t.nameLabel}
        value={name}
        onChangeText={(v) => {
          setName(v);
          setSaved(false);
        }}
        maxLength={40}
        status={error ? 'error' : saved ? 'success' : 'default'}
        helperText={error ?? (saved ? t.saved : t.nameHelper)}
        testID="profile-name"
      />
      <Button label={t.saveName} kind="secondary" showArrow={false} loading={saving} onPress={save} testID="profile-save-name" />
    </SettingsSection>
  );
}
