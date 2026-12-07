import { Text, View } from 'react-native';

import { useTheme } from '../../../themes/ThemeProvider';
import { Badge } from '../../atoms/Badge';
import { Button } from '../../atoms/Button';
import { getMemoryItemStyles } from './MemoryItem.styles';
import type { MemoryItemProps } from './MemoryItem.types';

/**
 * Mentorium Forge MemoryItem — Figma "MemoryItem" (4:23004), handoff 4:25365.
 * A card that is NOT itself pressable: texts are read in order and every action
 * is its own Button (separately focusable, 48 dp). Pending AI proposals must be
 * approved explicitly by the user (handoff rule) — the screen passes the
 * approve / reject actions.
 * Platform notes: none — identical on iOS, Android and web.
 */
export function MemoryItem({ eyebrow, title, description, badges, actions, editor, testID }: MemoryItemProps) {
  const theme = useTheme();
  const styles = getMemoryItemStyles(theme);
  return (
    <View testID={testID} style={styles.container}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {editor !== undefined ? (
        <View style={styles.editor}>{editor}</View>
      ) : (
        <>
          {description ? <Text style={styles.description}>{description}</Text> : null}
          {badges && badges.length > 0 ? (
            <View style={styles.badges}>
              {badges.map((badge) => (
                <Badge key={badge.label} label={badge.label} status={badge.status ?? 'info'} />
              ))}
            </View>
          ) : null}
          {actions && actions.length > 0 ? (
            <View style={styles.actions}>
              {actions.map((action) => (
                <Button
                  key={action.key}
                  label={action.label}
                  kind={action.kind ?? 'ghost'}
                  size="small"
                  showArrow={false}
                  onPress={action.onPress}
                  disabled={action.disabled}
                  loading={action.loading}
                  accessibilityLabel={action.accessibilityLabel}
                  accessibilityHint={action.accessibilityHint}
                  testID={testID ? `${testID}-action-${action.key}` : undefined}
                />
              ))}
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}
