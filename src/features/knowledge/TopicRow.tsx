import { Pressable, Text, View } from 'react-native';

import { Badge, Icon, ProgressBar, useTheme } from '@/design-system';

import { masteryStatus, type TreeRow } from './knowledgeTree';
import { getKnowledgeStyles } from './knowledge.styles';
import { knowledgeStrings as t } from './strings';

const BADGE_STATUS = { mastered: 'success', learning: 'warning', todo: 'info' } as const;

export interface TopicRowProps {
  readonly row: TreeRow;
  readonly onToggle: (id: string) => void;
  readonly onOpen: (id: string) => void;
}

/** One indented tree row: expand toggle · name + mastery bar · status. */
export function TopicRow({ row, onToggle, onOpen }: TopicRowProps) {
  const theme = useTheme();
  const styles = getKnowledgeStyles(theme);
  const { topic, depth, hasChildren, expanded } = row;
  const status = masteryStatus(topic.mastery);
  return (
    <View style={[styles.row, { marginLeft: depth * theme.spacing[16] }]} testID={`topic-row-${topic.id}`}>
      {hasChildren ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={expanded ? t.collapse(topic.name) : t.expand(topic.name)}
          accessibilityState={{ expanded }}
          onPress={() => onToggle(topic.id)}
          style={styles.toggle}
          testID={`topic-toggle-${topic.id}`}
        >
          <View style={expanded ? styles.toggleOpen : undefined}>
            <Icon name="chevron-right" color={theme.colors.action.accent} size={theme.spacing[24]} />
          </View>
        </Pressable>
      ) : (
        <View style={styles.togglePlaceholder} />
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${topic.name}, ${t.mastery(topic.mastery)}, ${t.status[status]}`}
        accessibilityHint={t.openTopic}
        onPress={() => onOpen(topic.id)}
        style={({ pressed }) => [styles.rowBody, pressed ? styles.rowPressed : null]}
        testID={`topic-open-${topic.id}`}
      >
        <View style={styles.rowHeader}>
          <Text style={styles.name}>{topic.name}</Text>
          <Text style={styles.percent}>{t.mastery(topic.mastery)}</Text>
        </View>
        <ProgressBar value={topic.mastery} accessibilityLabel={t.masteryLabel(topic.name)} />
        <View style={styles.chips}>
          <Badge label={t.status[status]} status={BADGE_STATUS[status]} />
        </View>
      </Pressable>
    </View>
  );
}
