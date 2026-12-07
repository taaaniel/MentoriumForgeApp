import { StyleSheet } from 'react-native';

import { moleculesM2Images, type MoleculeImageAsset } from '../../../assets/moleculesM2';
import type { Theme } from '../../../themes/types';
import type { ResourceKind } from './ResourceBadge.types';

/**
 * Off-scale metrics hard-coded in Figma (no variable bound).
 * PROPOSED TOKENS (pending design confirmation):
 * - components.card.paddingVertical = 14 (4:23028 py-14)
 * - components.card.gap = 5           (4:23028 and 13:1895 gap-5)
 * - components.resourceTile.minHeight = 83 (13:1895 min-h-83)
 */
export const CARD_PADDING_VERTICAL = 14;
export const CARD_CONTENT_GAP = 5;
export const RESOURCE_TILE_MIN_HEIGHT = 83;

export const RESOURCE_GLYPHS: Readonly<Record<ResourceKind, MoleculeImageAsset>> = {
  brass: moleculesM2Images.resourceBrass,
  crystal: moleculesM2Images.resourceCrystal,
  parchment: moleculesM2Images.resourceParchment,
  fire: moleculesM2Images.resourceFire,
};

export interface ResourceBadgeColors {
  readonly background: string;
  readonly border: string;
  readonly eyebrow: string;
  readonly amount: string;
  readonly name: string;
  /** Tile only (City 13:1895); the component card 4:23028 has no shadow. */
  readonly tileShadow: string;
}

/**
 * Pure mapping to semantic tokens (Figma variables on 4:23028 and 13:1894):
 * surface/default (card/fill) · border/subtle · action/accent · text/primary ·
 * text/secondary. The tile shadow is not a Figma variable; mapped to elevation 8.
 */
export function resolveResourceBadgeColors(theme: Theme): ResourceBadgeColors {
  const c = theme.colors;
  return {
    background: theme.components.card.fill,
    border: theme.components.card.border,
    eyebrow: c.action.accent,
    amount: c.text.primary,
    name: c.text.secondary,
    tileShadow: theme.elevation[8],
  };
}

export function createResourceBadgeStyles(theme: Theme) {
  const card = theme.components.card;
  const colors = resolveResourceBadgeColors(theme);
  return StyleSheet.create({
    shell: {
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderWidth: theme.borderWidth.hairline,
      borderRadius: card.radius,
    },
    tile: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: CARD_CONTENT_GAP,
      minHeight: RESOURCE_TILE_MIN_HEIGHT,
      padding: theme.spacing[8],
      boxShadow: colors.tileShadow,
    },
    card: {
      alignItems: 'stretch',
      gap: CARD_CONTENT_GAP,
      paddingHorizontal: card.padding,
      paddingVertical: CARD_PADDING_VERTICAL,
    },
    eyebrow: {
      ...theme.typography.labelSmall,
      color: colors.eyebrow,
    },
    amount: {
      ...theme.typography.titleMedium,
      color: colors.amount,
    },
    tileAmount: {
      textAlign: 'center',
    },
    name: {
      ...theme.typography.bodySmall,
      color: colors.name,
    },
  });
}

export type ResourceBadgeStyles = ReturnType<typeof createResourceBadgeStyles>;

const cache = new WeakMap<Theme, ResourceBadgeStyles>();

/** Memoised per theme object. */
export function getResourceBadgeStyles(theme: Theme): ResourceBadgeStyles {
  const cached = cache.get(theme);
  if (cached) return cached;
  const styles = createResourceBadgeStyles(theme);
  cache.set(theme, styles);
  return styles;
}
