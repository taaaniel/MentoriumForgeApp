import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { Button, EmptyState, ErrorMessage, IconButton, ListItem } from '@/design-system';
import { AgentCard, type AgentCardAction } from '@/design-system/components/organisms/AgentCard';
import type { Agent } from '@/domain';

import { appRoutes } from '../conversation/routes';
import { PageHeader, Screen, SectionTitle, useScreenStyles } from '../conversation/ui/ScreenLayout';
import { agentStrings as t } from './strings';
import { useAgentsList } from './useAgentsList';

/**
 * Agents tab — Figma Screen / Mobile / Agents (4:23391): page title + brass
 * "+" IconButton, stacked AgentCards (4:22976). Action rows, archive section
 * and confirmations: pending design. Agent portraits: pending asset export.
 */
export function AgentsScreen() {
  const styles = useScreenStyles();
  const list = useAgentsList();
  const [expanded, setExpanded] = useState<string | null>(null);

  const confirm = (title: string, body: string, label: string, action: () => void) =>
    Alert.alert(title, body, [
      { text: t.cancel, style: 'cancel' },
      { text: label, style: 'destructive', onPress: action },
    ]);

  const moreActions = (agent: Agent): AgentCardAction[] => [
    { label: t.clone, onPress: () => void list.clone(agent), kind: 'ghost' },
    { label: t.context, onPress: () => router.push(appRoutes.context(agent.id)), kind: 'ghost' },
    {
      label: t.archive,
      kind: 'ghost',
      onPress: () => confirm(t.archiveConfirmTitle, t.archiveConfirmBody, t.archive, () => void list.archive(agent)),
    },
    {
      label: t.remove,
      kind: 'destructive',
      onPress: () => confirm(t.deleteConfirmTitle, t.deleteConfirmBody, t.remove, () => void list.remove(agent)),
    },
  ];

  return (
    <Screen edges={['top', 'left', 'right']}>
      <PageHeader
        title={t.listTitle}
        subtitle={t.listSubtitle}
        trailing={<IconButton icon="plus" kind="primary" accessibilityLabel={t.newAgent} onPress={() => router.push(appRoutes.newAgent())} />}
      />
      {list.actionError ? (
        <ErrorMessage title={t.actionError} description={list.actionError} action={{ label: t.cancel, kind: 'ghost', onPress: list.dismissError }} />
      ) : null}
      {list.error && !list.data ? (
        <ErrorMessage title={t.loadError} description={list.error} action={{ label: t.retry, onPress: list.reload }} />
      ) : null}
      {!list.data && !list.error ? (
        <>
          <AgentCard title="" loading loadingLabel={t.loading} />
          <AgentCard title="" loading loadingLabel={t.loading} />
        </>
      ) : null}
      {list.data && list.data.agents.length === 0 ? (
        <EmptyState title={t.emptyTitle} description={t.emptyBody} action={{ label: t.newAgent, onPress: () => router.push(appRoutes.newAgent()) }} />
      ) : null}
      {list.data?.agents.map(({ agent, active }) => {
        const isExpanded = expanded === agent.id;
        return (
          <AgentCard
            key={agent.id}
            testID={`agent-${agent.id}`}
            eyebrow={[agent.difficulty, t.minutes(agent.sessionMinutes)].filter(Boolean).join(' · ')}
            title={agent.name}
            description={agent.description}
            statusLabel={active ? t.activeSession : undefined}
            statusTone="warning"
            primaryAction={{
              label: active ? t.resume : t.start,
              onPress: () => router.push(appRoutes.startConversation(agent.id)),
              loading: list.busyId === agent.id,
              testID: `agent-${agent.id}-start`,
            }}
            secondaryActions={[
              { label: t.edit, onPress: () => router.push(appRoutes.editAgent(agent.id)) },
              { label: isExpanded ? t.less : t.more, kind: 'ghost', onPress: () => setExpanded(isExpanded ? null : agent.id) },
              ...(isExpanded ? moreActions(agent) : []),
            ]}
          />
        );
      })}
      {list.data && list.data.archived.length > 0 ? (
        <>
          <SectionTitle>{t.archived}</SectionTitle>
          {list.data.archived.map((agent) => (
            <View key={agent.id} style={styles.stackTight}>
              <ListItem title={agent.name} description={agent.description} />
              <View style={styles.row}>
                <Button label={t.restore} kind="outline" size="small" onPress={() => void list.restore(agent)} />
                <Button
                  label={t.remove}
                  kind="destructive"
                  size="small"
                  onPress={() => confirm(t.deleteConfirmTitle, t.deleteConfirmBody, t.remove, () => void list.remove(agent))}
                />
              </View>
            </View>
          ))}
        </>
      ) : null}
    </Screen>
  );
}
