import { Pressable, Text, View, type AccessibilityActionEvent } from 'react-native';

import { Badge } from '../../atoms/Badge';
import { Button } from '../../atoms/Button';
import { useTheme } from '../../../themes/ThemeProvider';
import { getConversationBubbleStyles, resolveConversationBubbleColors } from './ConversationBubble.styles';
import type { ConversationBubbleLabels, ConversationBubbleProps } from './ConversationBubble.types';

export const CONVERSATION_BUBBLE_LABELS: ConversationBubbleLabels = {
  pending: 'Pisze odpowiedź…',
  failed: 'Nie udało się',
  cancelled: 'Anulowano',
  retry: 'Ponów',
  commentPrefix: 'Twój komentarz',
  longPressAction: 'Dodaj komentarz',
};

/** "Speaker: message" — speaker first, so the role never depends on alignment alone. */
export function buildBubbleAccessibilityLabel(
  speakerName: string,
  text: string,
  status: string | null,
  comment: string | null,
  labels: ConversationBubbleLabels,
): string {
  return [`${speakerName}: ${text}`, status, comment ? `${labels.commentPrefix}: ${comment}` : null]
    .filter((part): part is string => Boolean(part))
    .join('. ');
}

/**
 * Mentorium Forge ConversationBubble — Figma component 4:23045 (Speaker = Agent / Learner),
 * handoff 4:25509 (stories Agent, Learner, LongText, Offline, DarkTheme).
 *
 * The transcript part (speaker + text + status + comment) is one accessibility
 * element in chronological order; the retry button is a separate target. The
 * pending placeholder is not a live region (handoff: announce only stable text).
 * Long press opens the comment action; screen readers get it as an
 * accessibility action. Platform notes: none.
 */
export function ConversationBubble({
  speaker,
  speakerName,
  message,
  status = 'complete',
  errorText,
  comment,
  onRetry,
  onLongPress,
  labels: labelOverrides,
  testID,
}: ConversationBubbleProps) {
  const theme = useTheme();
  const styles = getConversationBubbleStyles(theme);
  const colors = resolveConversationBubbleColors(speaker, theme);
  const labels = { ...CONVERSATION_BUBBLE_LABELS, ...labelOverrides };

  const isPending = status === 'pending';
  const isProblem = status === 'failed' || status === 'cancelled';
  const shownText = isPending ? labels.pending : message;
  const statusText = isProblem
    ? [status === 'failed' ? labels.failed : labels.cancelled, errorText].filter(Boolean).join(': ')
    : null;

  const onAccessibilityAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName === 'longpress') onLongPress?.();
  };

  return (
    <View style={[styles.row, speaker === 'learner' ? styles.rowLearner : styles.rowAgent]} testID={testID}>
      <View style={[styles.bubble, { backgroundColor: colors.background }]}>
        <Pressable
          accessible
          accessibilityRole="text"
          accessibilityLabel={buildBubbleAccessibilityLabel(speakerName, shownText, statusText, comment ?? null, labels)}
          accessibilityState={{ busy: isPending }}
          accessibilityActions={onLongPress ? [{ name: 'longpress', label: labels.longPressAction }] : undefined}
          onAccessibilityAction={onLongPress ? onAccessibilityAction : undefined}
          onLongPress={onLongPress}
          disabled={!onLongPress}
          style={styles.content}
          testID={testID ? `${testID}-content` : undefined}
        >
          <Text style={[styles.speaker, { color: colors.speaker }]}>{speakerName}</Text>
          <Text style={[styles.message, { color: colors.message }]} selectable={!isPending}>
            {shownText}
          </Text>
          {comment ? (
            <Text style={[styles.meta, { color: colors.meta }]}>
              {labels.commentPrefix}: {comment}
            </Text>
          ) : null}
        </Pressable>
        {isProblem ? (
          <View style={styles.actions}>
            <Badge
              label={statusText ?? labels.failed}
              status={status === 'failed' ? 'error' : 'offline'}
              testID={testID ? `${testID}-status` : undefined}
            />
            {onRetry ? <Button label={labels.retry} kind="outline" size="small" onPress={onRetry} /> : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}
