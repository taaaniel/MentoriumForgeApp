import { StyleSheet } from 'react-native';

import type { Theme } from '../../../themes/types';
import { CARD_CONTENT_GAP, resolveMessageCardColors, type MessageCardColors } from '../EmptyState/EmptyState.styles';

/**
 * ErrorMessage reuses the EmptyState card tokens: Figma 4:23024 binds the same
 * variables (card/fill, border/subtle, action/accent, text/primary,
 * text/secondary) and does not use status/error. Kept as its own resolver so a
 * future approved error treatment changes only this file.
 */
export function resolveErrorMessageColors(theme: Theme): MessageCardColors {
  return resolveMessageCardColors(theme);
}

export function createErrorMessageStyles(_theme: Theme) {
  return StyleSheet.create({
    // The live-region wrapper takes over the copy gap.
    copy: { gap: CARD_CONTENT_GAP },
  });
}

export type ErrorMessageStyles = ReturnType<typeof createErrorMessageStyles>;

const cache = new WeakMap<Theme, ErrorMessageStyles>();

export function getErrorMessageStyles(theme: Theme): ErrorMessageStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createErrorMessageStyles(theme);
  cache.set(theme, styles);
  return styles;
}
