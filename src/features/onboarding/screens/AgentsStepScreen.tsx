import { useState } from 'react';
import { Text } from 'react-native';

import { useServiceQuery } from '@/app-services';
import { Checkbox, ListItem, Skeleton, useTheme } from '@/design-system';
import type { Agent } from '@/domain';

import { OnboardingLayout } from '../components/OnboardingLayout';
import { getOnboardingStyles } from '../onboarding.styles';
import { onboardingStrings as t } from '../strings';
import { useOnboardingStep } from '../useOnboardingNavigation';

/**
 * Initial agents. Defaults (English Coach, Frontend Interview Coach) are seeded by
 * ensureDefaults and therefore preselected; unchecking archives (history kept),
 * re-checking restores. Each toggle is saved immediately.
 * Pending design: no dedicated Figma frame (list follows ListItem 4:23032).
 */
export function AgentsStepScreen() {
  const theme = useTheme();
  const styles = getOnboardingStyles(theme);
  const { services, goBack, goNext, error, setError } = useOnboardingStep('agents');
  const { data: agents } = useServiceQuery((s) => s.repos.agents.list({ includeArchived: true }));
  const [busyId, setBusyId] = useState<string | null>(null);

  const toggle = async (agent: Agent, active: boolean) => {
    setBusyId(agent.id);
    setError(null);
    try {
      if (active) await services.repos.agents.update(agent.id, { archivedAt: null });
      else await services.repos.agents.archive(agent.id);
      services.notifyDataChanged();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t.saveError);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <OnboardingLayout
      step="agents"
      title={t.agents.title}
      description={t.agents.description}
      onPrimary={goNext}
      onBack={goBack}
      error={error}
    >
      {agents === undefined ? <Skeleton fullWidth /> : null}
      {agents?.map((agent) => {
        const active = agent.archivedAt === null;
        return (
          <ListItem
            key={agent.id}
            eyebrow={t.agents.eyebrow}
            title={agent.name}
            description={agent.description}
            selected={active}
            control={
              <Checkbox
                accessibilityLabel={agent.name}
                checked={active}
                disabled={busyId === agent.id}
                onChange={(checked) => void toggle(agent, checked)}
              />
            }
          />
        );
      })}
      <Text style={styles.muted}>{t.agents.archivedHint}</Text>
    </OnboardingLayout>
  );
}
