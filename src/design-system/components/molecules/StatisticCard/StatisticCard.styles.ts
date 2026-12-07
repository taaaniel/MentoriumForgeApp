import { StyleSheet } from 'react-native';

import { moleculesM2Images, type MoleculeImageAsset } from '../../../assets/moleculesM2';
import type { Theme } from '../../../themes/types';
import type { StatisticCardIcon } from './StatisticCard.types';

/**
 * Off-scale metrics hard-coded in Figma (no variable bound).
 * PROPOSED TOKENS (pending design confirmation):
 * - components.card.paddingVertical = 14 (4:22988 py-14; card.padding is 16)
 * - components.card.gap = 5           (4:22988 gap-5)
 * - components.statTile.gap = 2       (13:1819 gap-2)
 */
export const CARD_PADDING_VERTICAL = 14;
export const CARD_CONTENT_GAP = 5;
export const STAT_TILE_GAP = 2;

/** Figma draws the fire glyph at 27 px in the "Seria" tile (13:1820), City glyphs at 29 px. */
export const STATISTIC_ICONS: Readonly<Record<StatisticCardIcon, MoleculeImageAsset>> = {
  streak: { ...moleculesM2Images.resourceFire, size: 27 },
  learning: moleculesM2Images.cityProgress,
  progress: moleculesM2Images.cityCastle,
};

export interface StatisticCardColors {
  readonly background: string;
  readonly border: string;
  /** Card eyebrow (MF / Label Small, action.accent). */
  readonly eyebrow: string;
  /** Tile label (MF / Caption, text.primary). */
  readonly tileLabel: string;
  readonly value: string;
  readonly caption: string;
  readonly shadow: string;
}

/**
 * Pure mapping to semantic tokens (Figma variables on 4:22988 and 13:1818):
 * card/fill · border/subtle · action/accent · text/primary · text/secondary.
 * Shadow: Figma uses an un-tokenised brown shadow; mapped to elevation 8.
 */
export function resolveStatisticCardColors(theme: Theme): StatisticCardColors {
  const c = theme.colors;
  return {
    background: theme.components.card.fill,
    border: theme.components.card.border,
    eyebrow: c.action.accent,
    tileLabel: c.text.primary,
    value: c.text.primary,
    caption: c.text.secondary,
    shadow: theme.elevation[8],
  };
}

export function createStatisticCardStyles(theme: Theme) {
  const card = theme.components.card;
  const colors = resolveStatisticCardColors(theme);
  return StyleSheet.create({
    shell: {
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderWidth: theme.borderWidth.hairline,
      borderRadius: card.radius,
      boxShadow: colors.shadow,
    },
    card: {
      alignItems: 'stretch',
      gap: CARD_CONTENT_GAP,
      paddingHorizontal: card.padding,
      paddingVertical: CARD_PADDING_VERTICAL,
    },
    tile: {
      alignItems: 'center',
      gap: STAT_TILE_GAP,
      padding: theme.spacing[12],
    },
    eyebrow: {
      ...theme.typography.labelSmall,
      color: colors.eyebrow,
    },
    tileLabel: {
      ...theme.typography.caption,
      color: colors.tileLabel,
      textAlign: 'center',
    },
    value: {
      ...theme.typography.h3,
      color: colors.value,
    },
    tileValue: {
      textAlign: 'center',
    },
    caption: {
      ...theme.typography.bodySmall,
      color: colors.caption,
    },
  });
}

export type StatisticCardStyles = ReturnType<typeof createStatisticCardStyles>;

const cache = new WeakMap<Theme, StatisticCardStyles>();

/** Memoised per theme object. */
export function getStatisticCardStyles(theme: Theme): StatisticCardStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createStatisticCardStyles(theme);
  cache.set(theme, styles);
  return styles;
}
