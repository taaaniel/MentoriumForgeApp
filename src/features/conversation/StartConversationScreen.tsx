import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Text } from 'react-native';

import { ErrorMessage, useTheme } from '@/design-system';

import { appRoutes } from './routes';
import { conversationStrings as t } from './strings';
import { Centered, Screen, TopBar, useScreenStyles } from './ui/ScreenLayout';
import { useStartConversation } from './useStartConversation';

/** `/conversation/start?agentId=` — start-or-resume helper (pending design: no Figma frame; uses EmptyState/ErrorMessage patterns). */
export function StartConversationScreen({ agentId }: { readonly agentId: string | undefined }) {
  const theme = useTheme();
  const styles = useScreenStyles();
  const { phase, retry, cancel } = useStartConversation(agentId);

  useEffect(() => {
    if (phase.kind === 'done') router.replace(appRoutes.conversation(phase.conversationId));
    if (phase.kind === 'cancelled') {
      if (router.canGoBack()) router.back();
      else router.replace(appRoutes.agents());
    }
  }, [phase]);

  return (
    <Screen scroll={false} header={<TopBar title={t.startTitle} onBack={cancel} backLabel={t.back} showBackLabel />}>
      <Centered>
        {phase.kind === 'working' || phase.kind === 'done' ? (
          <>
            <ActivityIndicator color={theme.colors.action.accent} accessibilityLabel={t.startTitle} />
            <Text style={styles.muted} accessibilityLiveRegion="polite">
              {phase.kind === 'working' && phase.step === 'starting' ? t.startStarting : t.startResuming}
            </Text>
          </>
        ) : null}
        {phase.kind === 'not_configured' ? (
          <ErrorMessage
            title={t.notConfiguredTitle}
            description={phase.message}
            action={{ label: t.openProviderSettings, onPress: () => router.push(appRoutes.providerSettings()) }}
          />
        ) : null}
        {phase.kind === 'error' ? (
          <ErrorMessage title={t.startErrorTitle} description={phase.message} action={{ label: t.startRetry, onPress: () => void retry() }} />
        ) : null}
      </Centered>
    </Screen>
  );
}
