import { StyleSheet } from 'react-native';

import type { Theme } from '../../../themes/types';
import type { GoalCardColors } from './GoalCard.types';

/**
 * Figma GoalCard (4:22980): card/fill, border/subtle, radius card/radius (20),
 * padding 16 × 14, gap 5; eyebrow MF / Label Small (action/accent), title
 * MF / Title Medium (text/primary), description MF / Body Small (text/secondary).
 * Same off-scale metrics as AgentCard (14 / 5).
 */
export const GOAL_CARD_PADDING_VERTICAL = 14;
export const GOAL_CARD_TEXT_GAP = 5;

export function resolveGoalCardColors(theme: Theme): GoalCardColors {
  const c = theme.colors;
  return {
    background: theme.components.card.fill,
    border: theme.components.card.border,
    eyebrow: c.action.accent,
    title: c.text.primary,
    description: c.text.secondary,
    shadow: theme.elevation[8],
  };
}

export function createGoalCardStyles(theme: Theme) {
  const colors = resolveGoalCardColors(theme);
  const card = theme.components.card;
  return StyleSheet.create({
    card: {
      width: '100%',
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderWidth: theme.borderWidth.hairline,
      borderRadius: card.radius,
      boxShadow: colors.shadow,
      paddingHorizontal: card.padding,
      paddingVertical: GOAL_CARD_PADDING_VERTICAL,
      gap: theme.spacing[12],
    },
    text: { gap: GOAL_CARD_TEXT_GAP, minHeight: theme.spacing[48] },
    eyebrow: { ...theme.typography.labelSmall, color: colors.eyebrow },
    title: { ...theme.typography.titleMedium, color: colors.title },
    description: { ...theme.typography.bodySmall, color: colors.description },
    statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing[8] },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing[8], alignItems: 'center' },
  });
}

export type GoalCardStyles = ReturnType<typeof createGoalCardStyles>;

const cache = new WeakMap<Theme, GoalCardStyles>();

export function getGoalCardStyles(theme: Theme): GoalCardStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createGoalCardStyles(theme);
  cache.set(theme, styles);
  return styles;
}
