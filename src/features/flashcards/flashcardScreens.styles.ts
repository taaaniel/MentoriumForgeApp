import { StyleSheet } from 'react-native';

import type { Theme } from '@/design-system';

/** Shared layout for the flashcard screens (Figma Flashcards back 4:23742: gap 12, rating row of 4 equal columns). */
export function createFlashcardScreenStyles(theme: Theme) {
  return StyleSheet.create({
    stack: { gap: theme.spacing[12] },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing[8], alignItems: 'center' },
    stats: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing[8] },
    stat: { flexGrow: 1, flexBasis: '45%' },
    muted: { ...theme.typography.bodySmall, color: theme.colors.text.secondary },
    body: { ...theme.typography.bodyMedium, color: theme.colors.text.primary },
    ratings: { flexDirection: 'row', gap: theme.spacing[8], alignItems: 'flex-start' },
    rating: { flex: 1, alignItems: 'center', gap: theme.spacing[4], minWidth: 0 },
    ratingLabel: { ...theme.typography.labelSmall, color: theme.colors.text.primary, textAlign: 'center' },
    ratingInterval: { ...theme.typography.caption, color: theme.colors.text.secondary, textAlign: 'center' },
    card: {
      backgroundColor: theme.components.card.fill,
      borderColor: theme.components.card.border,
      borderWidth: theme.borderWidth.hairline,
      borderRadius: theme.components.card.radius,
      padding: theme.spacing[16],
      gap: theme.spacing[12],
    },
    cardTitle: { ...theme.typography.titleMedium, color: theme.colors.text.primary },
    notice: { ...theme.typography.bodySmall, color: theme.colors.status.success },
    multiline: { minHeight: 96 },
  });
}

export type FlashcardScreenStyles = ReturnType<typeof createFlashcardScreenStyles>;
const cache = new WeakMap<Theme, FlashcardScreenStyles>();
export function getFlashcardScreenStyles(theme: Theme): FlashcardScreenStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createFlashcardScreenStyles(theme);
  cache.set(theme, styles);
  return styles;
}
