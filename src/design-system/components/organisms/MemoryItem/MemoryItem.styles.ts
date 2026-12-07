import { StyleSheet } from 'react-native';

import type { Theme } from '../../../themes/types';
import type { MemoryItemAppearance } from './MemoryItem.types';

/**
 * Off-scale Figma metrics on MemoryItem 4:23004 (same as ListItem 4:23032):
 * vertical padding 14 px and text gap 5 px (PROPOSED TOKEN components.listItem.*).
 */
export const MEMORY_ITEM_PADDING_VERTICAL = 14;
export const MEMORY_ITEM_TEXT_GAP = 5;

/**
 * Pure state → token mapping (Figma variables on 4:23004):
 * card/fill + border.subtle, eyebrow action.accent, title text.primary,
 * description text.secondary. MemoryItem has a single visual variant; state is
 * carried by the eyebrow text and badges, never colour alone.
 */
export function resolveMemoryItemAppearance(theme: Theme): MemoryItemAppearance {
  const c = theme.colors;
  return {
    background: theme.components.card.fill,
    border: theme.components.card.border,
    eyebrow: c.action.accent,
    title: c.text.primary,
    description: c.text.secondary,
  };
}

export function createMemoryItemStyles(theme: Theme) {
  const a = resolveMemoryItemAppearance(theme);
  const card = theme.components.card;
  return StyleSheet.create({
    container: {
      alignSelf: 'stretch',
      gap: MEMORY_ITEM_TEXT_GAP,
      paddingHorizontal: card.padding,
      paddingVertical: MEMORY_ITEM_PADDING_VERTICAL,
      borderRadius: card.radius,
      borderWidth: theme.borderWidth.hairline,
      backgroundColor: a.background,
      borderColor: a.border,
    },
    // Figma "MF / Label Small".
    eyebrow: { ...theme.typography.labelSmall, color: a.eyebrow },
    // Figma "MF / Title Medium".
    title: { ...theme.typography.titleMedium, color: a.title },
    // Figma "MF / Body Small".
    description: { ...theme.typography.bodySmall, color: a.description },
    badges: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing[8],
      marginTop: theme.spacing[4],
    },
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing[8],
      marginTop: theme.spacing[4],
    },
    editor: {
      gap: theme.spacing[8],
      marginTop: theme.spacing[4],
    },
  });
}

export type MemoryItemStyles = ReturnType<typeof createMemoryItemStyles>;

const cache = new WeakMap<Theme, MemoryItemStyles>();

export function getMemoryItemStyles(theme: Theme): MemoryItemStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createMemoryItemStyles(theme);
  cache.set(theme, styles);
  return styles;
}
