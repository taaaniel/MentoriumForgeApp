import { StyleSheet } from 'react-native';

import type { Theme } from '../../../themes/types';

export function createFlashcardStyles(theme: Theme) {
  const card = theme.components.card;
  const code = {
    ...theme.typography.code,
    color: theme.colors.text.primary,
  };
  return StyleSheet.create({
    card: {
      width: '100%',
      backgroundColor: card.fill,
      borderColor: card.border,
      borderWidth: theme.borderWidth.hairline,
      borderRadius: card.radius,
      padding: theme.spacing[20],
      gap: theme.spacing[16],
      boxShadow: theme.elevation[8],
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing[8], flexWrap: 'wrap' },
    chip: {
      backgroundColor: theme.colors.surface.soft,
      borderRadius: theme.radius.full,
      paddingHorizontal: theme.spacing[12],
      paddingVertical: theme.spacing[4],
    },
    chipText: { ...theme.typography.labelSmall, color: theme.colors.action.accent },
    prompt: { ...theme.typography.numeric, color: theme.colors.text.primary },
    divider: { height: theme.borderWidth.hairline, backgroundColor: theme.colors.border.subtle },
    answer: { ...theme.typography.bodyMedium, color: theme.colors.text.primary },
    extra: { ...theme.typography.bodyMedium, color: theme.colors.text.secondary, fontStyle: 'italic' },
    codeBlock: {
      backgroundColor: theme.colors.surface.soft,
      borderRadius: theme.radius[12],
      padding: theme.spacing[12],
    },
    code,
  });
}

export type FlashcardStyles = ReturnType<typeof createFlashcardStyles>;
const cache = new WeakMap<Theme, FlashcardStyles>();
export function getFlashcardStyles(theme: Theme): FlashcardStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createFlashcardStyles(theme);
  cache.set(theme, styles);
  return styles;
}
