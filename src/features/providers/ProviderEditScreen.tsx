import { router } from 'expo-router';
import { Controller, useWatch } from 'react-hook-form';
import { Alert } from 'react-native';

import { AI_PROVIDER_KINDS, baseUrlWarning, getProviderDefaults, providerLabel } from '@/ai';
import { Badge, Button, Chip, ErrorMessage, Input, RadioButton, Skeleton } from '@/design-system';

import { Notice, PageHeading, SettingsScreen, SettingsSection, WrapRow } from '../settings/components/SettingsLayout';
import { settingsRoutes } from '../settings/routes';
import { settingsStrings } from '../settings/strings';
import { applyKindChange } from './providerForm';
import { providerStrings } from './strings';
import { useProviderEditor, useProviderRecord, type ProviderEditorDeps, type ProviderRecord } from './useProviderEditor';

const t = providerStrings.form;

export interface ProviderEditScreenProps extends ProviderEditorDeps {
  /** null → create a new provider. */
  readonly providerId: string | null;
}

/**
 * /settings/providers/new and /settings/providers/[id]. PENDING DESIGN: no Figma
 * frame for the provider form; composed from Input (4:22884), RadioButton
 * (4:22909), Chip (4:22966), Button (4:22845), Badge (4:22939) and option cards
 * as in Preferences 38:3919.
 */
export function ProviderEditScreen({ providerId, fetch }: ProviderEditScreenProps) {
  const record = useProviderRecord(providerId);
  if (record.loading && !record.data) return <SettingsScreen><Skeleton fullWidth /></SettingsScreen>;
  if (record.error || !record.data || (providerId !== null && !record.data.config)) {
    return (
      <SettingsScreen>
        <ErrorMessage
          title={t.notFound}
          description={record.error ?? undefined}
          action={{ label: settingsStrings.common.retry, onPress: record.reload }}
        />
      </SettingsScreen>
    );
  }
  return <ProviderForm key={record.data.config?.id ?? 'new'} record={record.data} fetch={fetch} />;
}

function ProviderForm({ record, fetch }: { readonly record: ProviderRecord; readonly fetch?: typeof globalThis.fetch }) {
  const editor = useProviderEditor(record, { fetch });
  const { form, config, busy } = editor;
  const { control, setValue, getValues } = form;
  const kind = useWatch({ control, name: 'kind' });
  const baseUrl = useWatch({ control, name: 'baseUrl' });
  const kindInfo = getProviderDefaults(kind);

  const onSave = async () => {
    const id = await editor.save();
    if (id && editor.isNew) router.replace(settingsRoutes.provider(id));
  };

  const onRemove = () => {
    if (!config) return;
    Alert.alert(t.removeConfirmTitle, t.removeConfirmMessage(config.name), [
      { text: settingsStrings.common.cancel, style: 'cancel' },
      {
        text: settingsStrings.common.delete,
        style: 'destructive',
        onPress: async () => {
          if (await editor.remove()) router.back();
        },
      },
    ]);
  };

  const warning = baseUrlWarning(kind, baseUrl);

  return (
    <SettingsScreen testID="provider-edit-screen">
      <PageHeading
        eyebrow={providerLabel(kind).toUpperCase()}
        title={config?.name ?? t.kindTitle}
        description={kindInfo.description}
      />
      {config?.isDefault ? <Badge label={t.isDefault} status="success" /> : null}

      <SettingsSection title={t.kindTitle}>
        <Controller
          control={control}
          name="kind"
          render={({ field }) => (
            <>
              {AI_PROVIDER_KINDS.map((k) => (
                <RadioButton
                  key={k}
                  label={providerLabel(k)}
                  selected={field.value === k}
                  fullWidth
                  testID={`provider-kind-${k}`}
                  onChange={() => {
                    const next = applyKindChange(getValues(), field.value, k);
                    field.onChange(k);
                    setValue('name', next.name);
                    setValue('baseUrl', next.baseUrl, { shouldValidate: false });
                  }}
                />
              ))}
            </>
          )}
        />
      </SettingsSection>

      <SettingsSection title={t.name}>
        <Controller
          control={control}
          name="name"
          render={({ field, fieldState }) => (
            <Input
              label={t.name}
              placeholder={t.namePlaceholder}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              status={fieldState.error ? 'error' : 'default'}
              helperText={fieldState.error?.message}
              testID="provider-name"
            />
          )}
        />
        <Controller
          control={control}
          name="baseUrl"
          render={({ field, fieldState }) => (
            <Input
              label={t.baseUrl}
              placeholder={kindInfo.baseUrlPlaceholder}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              status={fieldState.error ? 'error' : 'default'}
              helperText={fieldState.error?.message ?? warning ?? undefined}
              testID="provider-base-url"
            />
          )}
        />
      </SettingsSection>

      {kindInfo.isLocal ? (
        <SettingsSection title={t.lanTitle} testID="provider-lan-tips">
          {t.lanTips.map((tip) => (
            <Notice key={tip} message={`• ${tip}`} />
          ))}
        </SettingsSection>
      ) : null}

      <SettingsSection
        title={t.keyTitle}
        description={kindInfo.requiresApiKey ? t.keyRequired : t.keyOptional}
      >
        <Badge
            label={editor.hasKey ? t.keySaved : t.keyMissing}
            status={editor.hasKey ? 'success' : kindInfo.requiresApiKey ? 'warning' : 'info'}
          testID="provider-key-status"
        />
        <Controller
          control={control}
          name="apiKey"
          render={({ field }) => (
            <Input
              label={t.keyInput}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
              helperText={editor.hasKey ? t.keyInputHelperSaved : t.keyInputHelper}
              testID="provider-api-key"
            />
          )}
        />
        {editor.hasKey && config ? (
          <Button
            label={t.deleteKey}
            kind="outline"
            showArrow={false}
            loading={busy === 'deleteKey'}
            onPress={editor.deleteKey}
            testID="provider-delete-key"
          />
        ) : null}
      </SettingsSection>

      <SettingsSection title={t.model}>
        <Controller
          control={control}
          name="defaultModel"
          render={({ field }) => (
            <Input
              label={t.model}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              autoCapitalize="none"
              autoCorrect={false}
              helperText={field.value.trim() ? undefined : t.modelHelper}
              testID="provider-model"
            />
          )}
        />
        <Button
          label={t.fetchModels}
          kind="secondary"
          showArrow={false}
          loading={busy === 'models'}
          disabled={busy !== null && busy !== 'models'}
          onPress={editor.fetchModels}
          testID="provider-fetch-models"
        />
        {editor.models && editor.models.length > 0 ? (
          <Controller
            control={control}
            name="defaultModel"
            render={({ field }) => (
              <WrapRow>
                {(editor.models ?? []).map((m) => (
                  <Chip key={m} label={m} selected={field.value === m} onPress={() => field.onChange(m)} />
                ))}
              </WrapRow>
            )}
          />
        ) : null}
      </SettingsSection>

      <SettingsSection title={t.paramsTitle}>
        <Controller
          control={control}
          name="temperature"
          render={({ field, fieldState }) => (
            <Input
              label={t.temperature}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              keyboardType="decimal-pad"
              status={fieldState.error ? 'error' : 'default'}
              helperText={fieldState.error?.message ?? t.temperatureHelper}
              testID="provider-temperature"
            />
          )}
        />
        <Controller
          control={control}
          name="maxTokens"
          render={({ field, fieldState }) => (
            <Input
              label={t.maxTokens}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              keyboardType="number-pad"
              status={fieldState.error ? 'error' : 'default'}
              helperText={fieldState.error?.message ?? t.maxTokensHelper}
              testID="provider-max-tokens"
            />
          )}
        />
      </SettingsSection>

      <Notice message={editor.notice?.message} tone={editor.notice?.tone} testID="provider-notice" />

      <Button
        label={t.save}
        fullWidth
        loading={busy === 'save'}
        disabled={busy !== null && busy !== 'save'}
        onPress={onSave}
        testID="provider-save"
      />
      <Button
        label={t.test}
        kind="outline"
        fullWidth
        showArrow={false}
        loading={busy === 'test'}
        disabled={busy !== null && busy !== 'test'}
        onPress={editor.testConnection}
        testID="provider-test"
      />
      {config && !config.isDefault ? (
        <Button
          label={t.setDefault}
          kind="outline"
          fullWidth
          showArrow={false}
          loading={busy === 'default'}
          onPress={editor.setDefault}
          testID="provider-set-default"
        />
      ) : null}
      {config ? (
        <Button
          label={t.remove}
          kind="destructive"
          fullWidth
          showArrow={false}
          loading={busy === 'remove'}
          onPress={onRemove}
          testID="provider-remove"
        />
      ) : null}
    </SettingsScreen>
  );
}
