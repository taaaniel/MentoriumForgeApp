import type { ImageSourcePropType } from 'react-native';

/**
 * Raster pictograms used by the M2 molecules (StatisticCard, ResourceBadge).
 *
 * The Figma glyphs are multi-colour illustrations with fixed brand fills and
 * linear gradients (they do not take a theme colour), so they are shipped as
 * PNG exports instead of single-colour `IconGlyph` path data.
 *
 * - Exported 2026-12-03 from Figma file OFUtwecR8agRQOvjxKxjzt at scale 3
 *   (90 x 90 px for 30 dp, 87 x 87 px for 29 dp). Components always render
 *   them with an explicit dp size, so one file serves every density.
 * - 2026-12-04 (DS-QA-03): the PNGs were re-rasterised from the transparent SVG
 *   exports next to them (@resvg/resvg-js 2.6.2, same pixel sizes) because the
 *   Figma PNG exports had an opaque ivory background that showed on dark cards.
 *   Corner pixels verified alpha 0.
 * - Original SVG exports are kept next to each PNG in design/assets/icons/
 *   for provenance (see the README there).
 * - Decorative: every consumer supplies the accessible name as text.
 *
 * Pending: the lead decides whether these move into a shared asset registry.
 */

/** Metro returns an asset id; the browser catalog (Vite) returns a URL string. */
function toImageSource(asset: number | string): ImageSourcePropType {
  return typeof asset === 'string' ? { uri: asset } : asset;
}

export interface MoleculeImageAsset {
  readonly source: ImageSourcePropType;
  /** Rendered size in dp, as drawn in the Figma usage frame. */
  readonly size: number;
  /** Figma master component of the glyph. */
  readonly figmaNodeId: string;
  /** Instance the PNG was exported from. */
  readonly exportedFrom: string;
}

export const moleculesM2Images = {
  /** "Icon / brass" 13:707 — exported from City resource row instance 13:1896 (30 px). */
  resourceBrass: {
    source: toImageSource(require<number | string>('../../../design/assets/icons/resource-brass.png')),
    size: 30,
    figmaNodeId: '13:707',
    exportedFrom: '13:1896',
  },
  /** "Icon / crystal" 13:694 — exported from City resource row instance 13:1902 (30 px). */
  resourceCrystal: {
    source: toImageSource(require<number | string>('../../../design/assets/icons/resource-crystal.png')),
    size: 30,
    figmaNodeId: '13:694',
    exportedFrom: '13:1902',
  },
  /** "Icon / parchment" 13:713 — exported from City resource row instance 13:1909 (30 px). */
  resourceParchment: {
    source: toImageSource(require<number | string>('../../../design/assets/icons/resource-parchment.png')),
    size: 30,
    figmaNodeId: '13:713',
    exportedFrom: '13:1909',
  },
  /**
   * "Icon / fire" 13:701 — exported from City resource row instance 13:1916 (30 px).
   * Also used by the Dashboard "Seria" metric tile (instance 13:1820, drawn at 27 px).
   */
  resourceFire: {
    source: toImageSource(require<number | string>('../../../design/assets/icons/resource-fire.png')),
    size: 30,
    figmaNodeId: '13:701',
    exportedFrom: '13:1916',
  },
  /** "Icon / City / progress" 38:3274 — exported from Dashboard metric instance 38:3300 (29 px). */
  cityProgress: {
    source: toImageSource(require<number | string>('../../../design/assets/icons/city-progress.png')),
    size: 29,
    figmaNodeId: '38:3274',
    exportedFrom: '38:3300',
  },
  /** "Icon / City / castle" 38:3256 — exported from Dashboard metric instance 38:3292 (29 px). */
  cityCastle: {
    source: toImageSource(require<number | string>('../../../design/assets/icons/city-castle.png')),
    size: 29,
    figmaNodeId: '38:3256',
    exportedFrom: '38:3292',
  },
} as const satisfies Record<string, MoleculeImageAsset>;

export type MoleculesM2ImageName = keyof typeof moleculesM2Images;
