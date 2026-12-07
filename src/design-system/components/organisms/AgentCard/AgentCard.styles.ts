import { StyleSheet } from 'react-native';

import type { Theme } from '../../../themes/types';
import type { AgentCardColors } from './AgentCard.types';

/**
 * Figma AgentCard (4:22976): card/fill, border/subtle, radius card/radius (20),
 * padding 16 × 14, gap 5; eyebrow MF / Label Small (action/accent), title
 * MF / Title Medium (text/primary), description MF / Body Small (text/secondary).
 * Same off-scale metrics as StatisticCard (14 / 5), pending token confirmation.
 */
export const AGENT_CARD_PADDING_VERTICAL = 14;
export const AGENT_CARD_TEXT_GAP = 5;

export function resolveAgentCardColors(theme: Theme): AgentCardColors {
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

export function createAgentCardStyles(theme: Theme) {
  const colors = resolveAgentCardColors(theme);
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
      paddingVertical: AGENT_CARD_PADDING_VERTICAL,
      gap: theme.spacing[12],
    },
    text: { gap: AGENT_CARD_TEXT_GAP },
    eyebrow: { ...theme.typography.labelSmall, color: colors.eyebrow },
    title: { ...theme.typography.titleMedium, color: colors.title },
    description: { ...theme.typography.bodySmall, color: colors.description },
    offline: { ...theme.typography.caption, color: colors.description },
    statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing[8] },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing[8], alignItems: 'center' },
  });
}

export type AgentCardStyles = ReturnType<typeof createAgentCardStyles>;

const cache = new WeakMap<Theme, AgentCardStyles>();

export function getAgentCardStyles(theme: Theme): AgentCardStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createAgentCardStyles(theme);
  cache.set(theme, styles);
  return styles;
}
