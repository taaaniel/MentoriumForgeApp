import { StyleSheet } from 'react-native';

import type { Theme } from '@/design-system';

/**
 * Figma Voice session (4:23623): transcript on background/default, bottom
 * control panel = card fill + border/subtle, radius 20, margin 20, with the
 * "Wstrzymaj" (secondary) and "Zakończ sesję" (outline) pair.
 */
export function createChatScreenStyles(theme: Theme) {
  const card = theme.components.card;
  return StyleSheet.create({
    list: { flex: 1 },
    listContent: {
      paddingHorizontal: theme.spacing[20],
      paddingVertical: theme.spacing[12],
      gap: theme.spacing[12],
    },
    panel: {
      marginHorizontal: theme.spacing[12],
      marginBottom: theme.spacing[8],
      padding: theme.spacing[12],
      gap: theme.spacing[12],
      backgroundColor: card.fill,
      borderColor: card.border,
      borderWidth: theme.borderWidth.hairline,
      borderRadius: card.radius,
      boxShadow: theme.elevation[8],
    },
    composerActions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: theme.spacing[8],
    },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing[8], justifyContent: 'flex-end' },
    split: { flexDirection: 'row', gap: theme.spacing[8] },
    splitItem: { flex: 1 },
    panelTitle: { ...theme.typography.titleSmall, color: theme.colors.text.primary },
  });
}

export type ChatScreenStyles = ReturnType<typeof createChatScreenStyles>;
const cache = new WeakMap<Theme, ChatScreenStyles>();
export function getChatScreenStyles(theme: Theme): ChatScreenStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createChatScreenStyles(theme);
  cache.set(theme, styles);
  return styles;
}
