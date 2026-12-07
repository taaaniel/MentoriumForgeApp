import { Pressable, Text, View } from 'react-native';

import { Badge } from '../../atoms/Badge';
import { Button } from '../../atoms/Button';
import { useTheme } from '../../../themes/ThemeProvider';
import { getGoalCardStyles } from './GoalCard.styles';
import type { GoalCardAction, GoalCardProps } from './GoalCard.types';

function ActionButton({ action, primary }: { action: GoalCardAction; primary: boolean }) {
  return (
    <Button
      label={action.label}
      onPress={action.onPress}
      kind={action.kind ?? (primary ? 'primary' : 'outline')}
      size="small"
      disabled={action.disabled}
      accessibilityHint={action.accessibilityHint}
      testID={action.testID}
    />
  );
}

/**
 * Mentorium Forge GoalCard — Figma component 4:22980 (eyebrow · title · description).
 * Status is always visible text (Badge). Text block is one accessible summary;
 * optional actions are separate buttons.
 */
export function GoalCard({
  eyebrow,
  title,
  description,
  statusLabel,
  statusTone = 'info',
  onPress,
  pressHint,
  primaryAction,
  secondaryActions = [],
  testID,
}: GoalCardProps) {
  const theme = useTheme();
  const styles = getGoalCardStyles(theme);
  const summary = [eyebrow, title, description, statusLabel].filter(Boolean).join(', ');
  const body = (
    <>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
    </>
  );

  return (
    <View style={styles.card} testID={testID}>
      {onPress ? (
        <Pressable
          style={styles.text}
          accessibilityRole="button"
          accessibilityLabel={summary}
          accessibilityHint={pressHint}
          onPress={onPress}
        >
          {body}
        </Pressable>
      ) : (
        <View style={styles.text} accessible accessibilityRole="summary" accessibilityLabel={summary}>
          {body}
        </View>
      )}
      {statusLabel ? (
        <View style={styles.statusRow}>
          <Badge label={statusLabel} status={statusTone} testID={testID ? `${testID}-status` : undefined} />
        </View>
      ) : null}
      {primaryAction || secondaryActions.length > 0 ? (
        <View style={styles.actions}>
          {primaryAction ? <ActionButton action={primaryAction} primary /> : null}
          {secondaryActions.map((action) => (
            <ActionButton key={action.label} action={action} primary={false} />
          ))}
        </View>
      ) : null}
    </View>
  );
}
