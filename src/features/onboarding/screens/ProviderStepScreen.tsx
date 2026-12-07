import { useState } from 'react';
import { Text, View } from 'react-native';

import { AI_PROVIDER_KINDS, baseUrlWarning, PROVIDER_DEFAULTS } from '@/ai';
import type { ConnectionTestResult } from '@/ai';
import { useServiceQuery } from '@/app-services';
import type { AiProviderConfig } from '@/domain';
import { Button, Chip, ErrorMessage, Input, useTheme } from '@/design-system';

import { OnboardingLayout } from '../components/OnboardingLayout';
import { getOnboardingStyles } from '../onboarding.styles';
import {
  defaultProviderForm,
  formFromConfig,
  hasErrors,
  saveProviderForm,
  testProviderConnection,
  validateProviderForm,
  type ProviderFormErrors,
  type ProviderFormValues,
} from '../providerForm';
import { onboardingStrings as t } from '../strings';
import { useOnboardingStep } from '../useOnboardingNavigation';

const MAX_MODEL_CHIPS = 8;

/** AI provider setup. Pending design: no dedicated Figma frame; follows Agent setup 4:23883 pattern. */
export function ProviderStepScreen() {
  const { data: loaded } = useServiceQuery(async (s) => {
    const existing = await s.repos.providers.getDefault();
    const hasSavedKey = existing ? (await s.keyVault.getApiKey(existing.id)) !== null : false;
    return { existing, hasSavedKey };
  });
  if (!loaded) return null;
  return <ProviderForm initialConfig={loaded.existing} initialHasSavedKey={loaded.hasSavedKey} />;
}

interface ProviderFormProps {
  readonly initialConfig: AiProviderConfig | null;
  readonly initialHasSavedKey: boolean;
}

function ProviderForm({ initialConfig, initialHasSavedKey }: ProviderFormProps) {
  const theme = useTheme();
  const styles = getOnboardingStyles(theme);
  const { services, saving, error, goBack, goNext, saveAndNext } = useOnboardingStep('provider');
  const [existing, setExisting] = useState<AiProviderConfig | null>(initialConfig);
  const [hasSavedKey, setHasSavedKey] = useState(initialHasSavedKey);
  const [form, setForm] = useState<ProviderFormValues>(() =>
    initialConfig ? formFromConfig(initialConfig) : defaultProviderForm('openai'),
  );
  const [errors, setErrors] = useState<ProviderFormErrors>({});
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);

  const info = PROVIDER_DEFAULTS[form.kind];
  const update = (patch: Partial<ProviderFormValues>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setTestResult(null);
  };
  const warning = baseUrlWarning(form.kind, form.baseUrl);

  const persist = async (): Promise<AiProviderConfig> => {
    const saved = await saveProviderForm(services, form, existing);
    setExisting(saved);
    if (form.apiKey.trim()) setHasSavedKey(true);
    services.notifyDataChanged();
    return saved;
  };

  const onTest = async () => {
    const found = validateProviderForm(form, { hasSavedKey, requireModel: false });
    setErrors(found);
    if (hasErrors(found)) return;
    setTesting(true);
    setTestResult(null);
    try {
      const saved = await persist();
      setTestResult(await testProviderConnection(services, saved));
    } catch (e: unknown) {
      setTestResult({ ok: false, latencyMs: 0, error: e instanceof Error ? e.message : t.saveError });
    } finally {
      setTesting(false);
    }
  };

  const onNext = () => {
    const found = validateProviderForm(form, { hasSavedKey, requireModel: true });
    setErrors(found);
    if (hasErrors(found)) return;
    void saveAndNext(() => persist());
  };

  const models = testResult?.ok ? (testResult.models ?? []).slice(0, MAX_MODEL_CHIPS) : info.suggestedModels;

  return (
    <OnboardingLayout
      step="provider"
      title={t.provider.title}
      description={t.provider.description}
      onPrimary={onNext}
      saving={saving}
      onBack={goBack}
      onSkip={goNext}
      error={error}
    >
      <Text style={styles.sectionTitle}>{t.provider.kindLabel}</Text>
      <View style={styles.chips}>
        {AI_PROVIDER_KINDS.map((kind) => (
          <Chip
            key={kind}
            label={PROVIDER_DEFAULTS[kind].label}
            selected={form.kind === kind}
            onPress={() => {
              if (kind !== form.kind) {
                setForm(defaultProviderForm(kind));
                setErrors({});
                setTestResult(null);
              }
            }}
          />
        ))}
      </View>
      <Text style={styles.muted}>{info.description}</Text>
      <Input
        label={t.provider.baseUrlLabel}
        value={form.baseUrl}
        onChangeText={(baseUrl) => update({ baseUrl })}
        placeholder={info.baseUrlPlaceholder}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        status={errors.baseUrl ? 'error' : 'default'}
        helperText={errors.baseUrl ?? warning ?? undefined}
      />
      <Input
        label={info.requiresApiKey ? t.provider.apiKeyLabel : t.provider.apiKeyOptionalLabel}
        value={form.apiKey}
        onChangeText={(apiKey) => update({ apiKey })}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="password"
        status={errors.apiKey ? 'error' : 'default'}
        helperText={errors.apiKey ?? (hasSavedKey ? t.provider.apiKeySavedHelper : t.provider.apiKeyHelper)}
      />
      <Input
        label={t.provider.modelLabel}
        value={form.model}
        onChangeText={(model) => update({ model })}
        autoCapitalize="none"
        autoCorrect={false}
        status={errors.model ? 'error' : 'default'}
        helperText={errors.model ?? t.provider.modelHelper}
      />
      {models.length > 0 ? (
        <View style={styles.chips}>
          {models.map((m) => (
            <Chip key={m} label={m} selected={form.model === m} onPress={() => update({ model: m })} />
          ))}
        </View>
      ) : null}
      <Button label={t.provider.test} kind="outline" fullWidth loading={testing} onPress={() => void onTest()} />
      {testResult?.ok ? (
        <Text style={styles.success} accessibilityLiveRegion="polite">
          {t.provider.testOk(testResult.latencyMs)}
          {testResult.models && testResult.models.length > 0 ? ` ${t.provider.modelsFound(testResult.models.length)}` : ''}
        </Text>
      ) : null}
      {testResult && !testResult.ok ? (
        <ErrorMessage title={t.provider.testFailed} description={testResult.error} />
      ) : null}
    </OnboardingLayout>
  );
}
