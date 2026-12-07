import { router } from 'expo-router';
import { Controller } from 'react-hook-form';
import { Text, View } from 'react-native';

import { Button, Checkbox, Chip, EmptyState, ErrorMessage, Input, Skeleton, Switch } from '@/design-system';
import { AGENT_TEMPLATES, type AgentTemplateId } from '@/domain';

import { appRoutes } from '../conversation/routes';
import { PageHeader, Screen, SectionTitle, useScreenStyles } from '../conversation/ui/ScreenLayout';
import type { AgentFormValues } from './agentForm';
import { parseGoals } from './agentForm';
import { agentStrings as t } from './strings';
import { useAgentEditor } from './useAgentEditor';

type TextField = Exclude<keyof AgentFormValues, 'useGlobalMemory' | 'skillIds' | 'templateId'>;

/**
 * `/agents/new` and `/agents/[id]` — Figma Agent setup (4:23883) header + Input
 * (4:22884); the full field set (instructions, provider, model, skills…) has no
 * approved frame yet: pending design, built from existing components.
 */
export function AgentEditorScreen({ agentId }: { readonly agentId?: string }) {
  const styles = useScreenStyles();
  const editor = useAgentEditor(agentId);
  const { control, watch, setValue, formState } = editor.form;
  const templateId = watch('templateId');
  const providerId = watch('providerId');
  const goals = parseGoals(watch('goals'));
  const goBack = () => (router.canGoBack() ? router.back() : router.replace(appRoutes.agents()));

  const field = (name: TextField, label: string, options: { multiline?: boolean; helper?: string; numeric?: boolean } = {}) => (
    <Controller
      control={control}
      name={name}
      render={({ field: f, fieldState }) => (
        <Input
          label={label}
          value={f.value}
          onChangeText={f.onChange}
          onBlur={f.onBlur}
          multiline={options.multiline}
          keyboardType={options.numeric ? 'number-pad' : undefined}
          status={fieldState.error ? 'error' : 'default'}
          helperText={fieldState.error?.message ?? options.helper}
          testID={`agent-field-${name}`}
        />
      )}
    />
  );

  const header = (
    <PageHeader eyebrow={t.editorEyebrow} title={agentId ? t.editorEditTitle : t.editorNewTitle} subtitle={t.editorSubtitle} />
  );

  if (editor.loading) {
    return (
      <Screen>
        {header}
        <Skeleton fullWidth />
      </Screen>
    );
  }
  if (editor.loadError || editor.notFound) {
    return (
      <Screen>
        {header}
        <ErrorMessage title={t.notFound} description={editor.loadError ?? undefined} action={{ label: t.back, onPress: goBack }} />
      </Screen>
    );
  }

  const save = async () => {
    if (await editor.save()) goBack();
  };

  return (
    <Screen>
      {header}
      {!agentId ? (
        <>
          <SectionTitle>{t.template}</SectionTitle>
          <View style={styles.row}>
            {[...AGENT_TEMPLATES.map((tpl) => ({ id: tpl.templateId as AgentTemplateId, name: tpl.name })), { id: 'custom' as const, name: t.templateCustom }].map((tpl) => (
              <Chip key={tpl.id} label={tpl.name} selected={templateId === tpl.id} onPress={() => editor.selectTemplate(tpl.id)} />
            ))}
          </View>
        </>
      ) : null}
      {field('name', t.name, { helper: t.nameHelper })}
      {field('description', t.description, { multiline: true })}
      {field('instructions', t.instructions, { multiline: true })}

      <SectionTitle>{t.provider}</SectionTitle>
      {editor.providers.length === 0 ? (
        <EmptyState title={t.providerNone} action={{ label: t.providerSettings, kind: 'outline', onPress: () => router.push(appRoutes.providerSettings()) }} />
      ) : (
        <View style={styles.row}>
          <Chip label={t.providerDefault} selected={providerId === ''} onPress={() => setValue('providerId', '', { shouldDirty: true })} />
          {editor.providers.map((p) => (
            <Chip key={p.id} label={p.name} selected={providerId === p.id} onPress={() => setValue('providerId', p.id, { shouldDirty: true })} />
          ))}
        </View>
      )}
      {field('model', t.model, { helper: t.modelHelper })}
      <View style={styles.row}>
        <Button
          label={t.fetchModels}
          kind="outline"
          size="small"
          loading={editor.modelsState.loading}
          disabled={editor.providers.length === 0}
          onPress={() => void editor.fetchModels()}
        />
      </View>
      {editor.modelsState.error ? <Text style={styles.muted}>{`${t.modelsError}: ${editor.modelsState.error}`}</Text> : null}
      {editor.models.length > 0 ? (
        <View style={styles.row}>
          {editor.models.map((m) => (
            <Chip key={m} label={m} selected={watch('model') === m} onPress={() => setValue('model', m, { shouldDirty: true })} />
          ))}
        </View>
      ) : null}
      {field('voice', t.voice)}
      {field('language', t.language)}
      {field('difficulty', t.difficulty)}
      {field('sessionMinutes', t.sessionMinutes, { numeric: true })}
      {field('goals', t.goals, { multiline: true })}
      {goals.length > 0 ? (
        <View style={styles.row}>
          {goals.map((g) => (
            <Chip key={g} label={g} selected />
          ))}
        </View>
      ) : null}
      {field('gradingRules', t.gradingRules, { multiline: true })}
      <Controller
        control={control}
        name="useGlobalMemory"
        render={({ field: f }) => <Switch label={t.useGlobalMemory} value={f.value} onChange={f.onChange} fullWidth />}
      />

      <SectionTitle>{t.skills}</SectionTitle>
      {editor.skills.length === 0 ? <Text style={styles.muted}>{t.noSkills}</Text> : null}
      <Controller
        control={control}
        name="skillIds"
        render={({ field: f }) => (
          <View style={styles.stackTight}>
            {editor.skills.map((skill) => (
              <Checkbox
                key={skill.id}
                label={skill.name}
                checked={f.value.includes(skill.id)}
                onChange={(checked) => f.onChange(checked ? [...f.value, skill.id] : f.value.filter((id) => id !== skill.id))}
                fullWidth
              />
            ))}
          </View>
        )}
      />

      {editor.saveError ? <ErrorMessage title={t.saveError} description={editor.saveError} /> : null}
      <Button label={t.save} fullWidth loading={formState.isSubmitting} onPress={() => void save()} testID="agent-save" />
      <Button label={t.back} kind="outline" fullWidth onPress={goBack} />
    </Screen>
  );
}
