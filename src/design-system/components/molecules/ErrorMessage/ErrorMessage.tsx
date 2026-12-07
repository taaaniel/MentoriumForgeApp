import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';

import { useTheme } from '../../../themes/ThemeProvider';
import { MessageCard } from '../EmptyState/EmptyState';
import { getErrorMessageStyles } from './ErrorMessage.styles';
import type { ErrorMessageProps } from './ErrorMessage.types';

/** "Offline. Brak połączenia. Sprawdź sieć…" — the text read for the alert. */
export function buildErrorAnnouncement(eyebrow: string | undefined, title: string, description?: string): string {
  return [eyebrow, title, description].filter((part) => part !== undefined && part !== '').join('. ');
}

/**
 * Mentorium Forge ErrorMessage — Figma component "ErrorMessage" (4:23024),
 * handoff 4:25455: issue label + recovery instruction.
 *
 * Status is conveyed by text (eyebrow + title), never by colour alone; Figma
 * uses the neutral card tokens, so no status/error colour is applied.
 *
 * Accessibility / platform notes:
 * - The copy is one element with role "alert" and the combined announcement as
 *   its name; the optional action stays a separate, focusable Button.
 * - Android: `accessibilityLiveRegion` polite / assertive (when `blocking`).
 * - iOS has no live regions: the message is announced with
 *   `AccessibilityInfo.announceForAccessibility` on mount and when it changes.
 * - Web: `role="alert"` when blocking, otherwise `role="status"`, with matching
 *   `aria-live`, because react-native-web ignores accessibilityLiveRegion.
 */
export function ErrorMessage({ blocking = false, ...content }: ErrorMessageProps) {
  const theme = useTheme();
  const styles = getErrorMessageStyles(theme);
  const announcement = buildErrorAnnouncement(content.eyebrow, content.title, content.description);
  const politeness = blocking ? 'assertive' : 'polite';

  // Ref guard: announce each distinct message once (StrictMode re-runs effects).
  const lastAnnounced = useRef<string | null>(null);
  useEffect(() => {
    if (Platform.OS !== 'ios' || lastAnnounced.current === announcement) return;
    lastAnnounced.current = announcement;
    AccessibilityInfo.announceForAccessibility(announcement);
  }, [announcement]);

  const isWeb = Platform.OS === 'web';

  return (
    <MessageCard
      {...content}
      defaultActionKind="outline"
      renderCopy={(copy) => (
        <View
          accessible
          accessibilityLabel={announcement}
          accessibilityRole={isWeb ? undefined : 'alert'}
          role={isWeb ? (blocking ? 'alert' : 'status') : undefined}
          accessibilityLiveRegion={politeness}
          aria-live={politeness}
          testID={content.testID ? `${content.testID}-message` : undefined}
          style={styles.copy}
        >
          {copy}
        </View>
      )}
    />
  );
}
