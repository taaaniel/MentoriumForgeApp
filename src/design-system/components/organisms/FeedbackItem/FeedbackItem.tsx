import { Text, View } from 'react-native';

import { Badge, type BadgeStatus } from '../../atoms/Badge';
import { Button } from '../../atoms/Button';
import { useTheme } from '../../../themes/ThemeProvider';
import { getFeedbackItemStyles } from './FeedbackItem.styles';
import type { FeedbackDecision, FeedbackItemLabels, FeedbackItemProps } from './FeedbackItem.types';

export const FEEDBACK_ITEM_LABELS: FeedbackItemLabels = {
  ai: 'Oryginał AI',
  user: 'Twoja wersja',
  pending: 'Do zatwierdzenia',
  accepted: 'Zaakceptowano',
  rejected: 'Odrzucono',
  accept: 'Akceptuj',
  reject: 'Odrzuć',
};

const DECISION_TONE: Readonly<Record<FeedbackDecision, BadgeStatus>> = {
  pending: 'warning',
  accepted: 'success',
  rejected: 'offline',
};

/**
 * Mentorium Forge FeedbackItem — Figma component 4:23008, Session feedback 4:23676,
 * handoff 4:25383 (stories OriginalAI, UserEdited, Accepted, Rejected).
 *
 * Provenance (AI original / user version) and decision are visible text badges,
 * never colour alone. Accept / Reject appear only while the decision is pending.
 * Platform notes: none.
 */
export function FeedbackItem({
  eyebrow,
  title,
  description,
  children,
  provenance,
  decision,
  onAccept,
  onReject,
  busy = false,
  labels: overrides,
  testID,
}: FeedbackItemProps) {
  const theme = useTheme();
  const styles = getFeedbackItemStyles(theme);
  const labels = { ...FEEDBACK_ITEM_LABELS, ...overrides };
  const showActions = decision === 'pending' && (onAccept || onReject);

  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.text} accessible accessibilityLabel={[eyebrow, title, description].filter(Boolean).join(', ')}>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={styles.title}>{title}</Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
      </View>
      {children}
      {provenance || decision ? (
        <View style={styles.badges}>
          {provenance ? (
            <Badge label={labels[provenance]} status={provenance === 'ai' ? 'info' : 'success'} testID={testID ? `${testID}-provenance` : undefined} />
          ) : null}
          {decision ? (
            <Badge label={labels[decision]} status={DECISION_TONE[decision]} testID={testID ? `${testID}-decision` : undefined} />
          ) : null}
        </View>
      ) : null}
      {showActions ? (
        <View style={styles.actions}>
          {onAccept ? (
            <Button label={labels.accept} size="small" onPress={onAccept} loading={busy} accessibilityHint={title} />
          ) : null}
          {onReject ? (
            <Button label={labels.reject} size="small" kind="outline" onPress={onReject} disabled={busy} accessibilityHint={title} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
