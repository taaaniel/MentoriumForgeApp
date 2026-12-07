import { StyleSheet } from 'react-native';

import type { Theme } from '../../../themes/types';
import type { FeedbackItemColors } from './FeedbackItem.types';

/** Figma FeedbackItem (4:23008): same card anatomy as AgentCard (padding 16 × 14, gap 5), no shadow. */
export const FEEDBACK_ITEM_PADDING_VERTICAL = 14;
export const FEEDBACK_ITEM_TEXT_GAP = 5;

export function resolveFeedbackItemColors(theme: Theme): FeedbackItemColors {
  const c = theme.colors;
  return {
    background: theme.components.card.fill,
    border: theme.components.card.border,
    eyebrow: c.action.accent,
    title: c.text.primary,
    description: c.text.secondary,
  };
}

export function createFeedbackItemStyles(theme: Theme) {
  const colors = resolveFeedbackItemColors(theme);
  const card = theme.components.card;
  return StyleSheet.create({
    card: {
      width: '100%',
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderWidth: theme.borderWidth.hairline,
      borderRadius: card.radius,
      paddingHorizontal: card.padding,
      paddingVertical: FEEDBACK_ITEM_PADDING_VERTICAL,
      gap: theme.spacing[12],
    },
    text: { gap: FEEDBACK_ITEM_TEXT_GAP },
    eyebrow: { ...theme.typography.labelSmall, color: colors.eyebrow },
    title: { ...theme.typography.titleMedium, color: colors.title },
    description: { ...theme.typography.bodySmall, color: colors.description },
    badges: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing[8] },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing[8] },
  });
}

export type FeedbackItemStyles = ReturnType<typeof createFeedbackItemStyles>;

const cache = new WeakMap<Theme, FeedbackItemStyles>();

export function getFeedbackItemStyles(theme: Theme): FeedbackItemStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createFeedbackItemStyles(theme);
  cache.set(theme, styles);
  return styles;
}
