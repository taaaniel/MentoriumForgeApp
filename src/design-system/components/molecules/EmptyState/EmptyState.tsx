import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { Button } from '../../atoms/Button';
import type { ButtonKind } from '../../atoms/Button';
import { useTheme } from '../../../themes/ThemeProvider';
import { getMessageCardStyles } from './EmptyState.styles';
import type { EmptyStateProps, MessageCardContent } from './EmptyState.types';

export type MessageCardProps = MessageCardContent & {
  readonly defaultActionKind: ButtonKind;
  /** Wraps the copy block (ErrorMessage turns it into a live region). */
  readonly renderCopy?: (copy: ReactNode) => ReactNode;
};

/**
 * Internal card shared by EmptyState (4:23020) and ErrorMessage (4:23024) —
 * both Figma components have the same anatomy: eyebrow · title · description.
 * Not exported from the design-system index.
 */
export function MessageCard({
  eyebrow,
  title,
  description,
  action,
  headingLevel = 3,
  testID,
  defaultActionKind,
  renderCopy,
}: MessageCardProps) {
  const theme = useTheme();
  const styles = getMessageCardStyles(theme);

  const copy = (
    <>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text accessibilityRole="header" aria-level={headingLevel} style={styles.title}>
        {title}
      </Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
    </>
  );

  return (
    <View testID={testID} style={styles.container}>
      {renderCopy ? renderCopy(copy) : <View style={styles.copy}>{copy}</View>}
      {action ? (
        <View style={styles.action}>
          <Button
            label={action.label}
            onPress={action.onPress}
            kind={action.kind ?? defaultActionKind}
            accessibilityHint={action.accessibilityHint}
            disabled={action.disabled}
            loading={action.loading}
            showArrow={false}
            testID={testID ? `${testID}-action` : undefined}
          />
        </View>
      ) : null}
    </View>
  );
}

/**
 * Mentorium Forge EmptyState — Figma component "EmptyState" (4:23020),
 * handoff 4:25437: context, descriptive headline and recovery.
 *
 * Accessibility: the title is a header so screen-reader users can jump to it;
 * copy is read in visual order. Optional single next step uses the Button atom.
 * No illustration: Figma 4:23020 has none (pending design).
 */
export function EmptyState(props: EmptyStateProps) {
  return <MessageCard {...props} defaultActionKind="primary" />;
}
