import { StyleSheet } from 'react-native';

import type { Theme } from '../../../themes/types';

/**
 * Off-scale metrics hard-coded in Figma 4:23020 / 4:23024 (no variable bound).
 * PROPOSED TOKENS (pending design confirmation):
 * - components.card.paddingVertical = 14
 * - components.card.gap = 5
 */
export const CARD_PADDING_VERTICAL = 14;
export const CARD_CONTENT_GAP = 5;

export interface MessageCardColors {
  readonly background: string;
  readonly border: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly description: string;
}

/**
 * Pure mapping to semantic tokens (Figma variables on 4:23020 and 4:23024):
 * card/fill · border/subtle · action/accent · text/primary · text/secondary.
 * Figma draws ErrorMessage with the same neutral tokens as EmptyState — it does
 * NOT use status/error; the status is carried by text (eyebrow + title).
 */
export function resolveMessageCardColors(theme: Theme): MessageCardColors {
  const c = theme.colors;
  return {
    background: theme.components.card.fill,
    border: theme.components.card.border,
    eyebrow: c.action.accent,
    title: c.text.primary,
    description: c.text.secondary,
  };
}

export function createMessageCardStyles(theme: Theme) {
  const card = theme.components.card;
  const colors = resolveMessageCardColors(theme);
  return StyleSheet.create({
    container: {
      alignItems: 'stretch',
      gap: CARD_CONTENT_GAP,
      paddingHorizontal: card.padding,
      paddingVertical: CARD_PADDING_VERTICAL,
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderWidth: theme.borderWidth.hairline,
      borderRadius: card.radius,
    },
    copy: {
      gap: CARD_CONTENT_GAP,
    },
    eyebrow: {
      ...theme.typography.labelSmall,
      color: colors.eyebrow,
    },
    title: {
      ...theme.typography.titleMedium,
      color: colors.title,
    },
    description: {
      ...theme.typography.bodySmall,
      color: colors.description,
    },
    // Not in Figma: spacing above the optional action (pending approval).
    action: {
      alignItems: 'flex-start',
      paddingTop: theme.spacing[8],
    },
  });
}

export type MessageCardStyles = ReturnType<typeof createMessageCardStyles>;

const cache = new WeakMap<Theme, MessageCardStyles>();

/** Memoised per theme object; shared by EmptyState and ErrorMessage. */
export function getMessageCardStyles(theme: Theme): MessageCardStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createMessageCardStyles(theme);
  cache.set(theme, styles);
  return styles;
}
