import { Text, View } from 'react-native';

import { Badge } from '../../atoms/Badge';
import { Button } from '../../atoms/Button';
import { Skeleton } from '../../atoms/Skeleton';
import { useTheme } from '../../../themes/ThemeProvider';
import { getAgentCardStyles } from './AgentCard.styles';
import type { AgentCardAction, AgentCardProps } from './AgentCard.types';

export const AGENT_CARD_OFFLINE_LABEL = 'Brak połączenia — rozmowa wymaga dostępu do modelu AI.';

function ActionButton({ action, primary, offline }: { action: AgentCardAction; primary: boolean; offline: boolean }) {
  return (
    <Button
      label={action.label}
      onPress={action.onPress}
      kind={action.kind ?? (primary ? 'primary' : 'outline')}
      size="small"
      disabled={action.disabled}
      loading={action.loading}
      offline={primary && offline}
      accessibilityHint={action.accessibilityHint}
      testID={action.testID}
    />
  );
}

/**
 * Mentorium Forge AgentCard — Figma component 4:22976, Agents screen 4:23391,
 * handoff 4:25239 (stories Default, Loading, Offline, LongText, DarkTheme).
 *
 * Texts are one accessible summary; actions are separate buttons, with exactly
 * one primary target. Status is always visible text (Badge). The card never
 * implies the agent is "online" (handoff: do not imply chat is online).
 * Agent portraits from the Figma Agents screen are not exported yet (pending asset).
 * Platform notes: none.
 */
export function AgentCard({
  title,
  eyebrow,
  description,
  statusLabel,
  statusTone = 'info',
  primaryAction,
  secondaryActions = [],
  loading = false,
  loadingLabel,
  offline = false,
  offlineLabel = AGENT_CARD_OFFLINE_LABEL,
  testID,
}: AgentCardProps) {
  const theme = useTheme();
  const styles = getAgentCardStyles(theme);

  if (loading) {
    return (
      <View style={styles.card} testID={testID}>
        <Skeleton label={loadingLabel} fullWidth />
      </View>
    );
  }

  const summary = [eyebrow, title, description, statusLabel].filter(Boolean).join(', ');

  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.text} accessible accessibilityRole="summary" accessibilityLabel={summary}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title}>{title}</Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
      </View>
      {statusLabel ? (
        <View style={styles.statusRow}>
          <Badge label={statusLabel} status={statusTone} testID={testID ? `${testID}-status` : undefined} />
        </View>
      ) : null}
      {offline ? <Text style={styles.offline}>{offlineLabel}</Text> : null}
      {primaryAction || secondaryActions.length > 0 ? (
        <View style={styles.actions}>
          {primaryAction ? <ActionButton action={primaryAction} primary offline={offline} /> : null}
          {secondaryActions.map((action) => (
            <ActionButton key={action.label} action={action} primary={false} offline={offline} />
          ))}
        </View>
      ) : null}
    </View>
  );
}
