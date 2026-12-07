import { atomsAGlyphs } from './glyphs/atomsA';
import { moleculesM1Glyphs } from './glyphs/moleculesM1';
import { navigationGlyphs } from './glyphs/navigation';

/**
 * Icon registry. Path data is copied verbatim from SVGs exported from Figma
 * (originals kept in design/assets/icons/ for provenance). Colour is applied at
 * render time from theme tokens, so one glyph serves every theme.
 */
export interface IconGlyph {
  readonly viewBox: number;
  readonly strokeWidth: number;
  readonly paths: readonly string[];
  readonly figmaNodeId: string;
}

export const iconRegistry = {
  ...atomsAGlyphs,
  ...moleculesM1Glyphs,
  ...navigationGlyphs,
  /** Figma "Icon / arrow" (node 13:609), Button trailing glyph 18 px (I13:719;13:610). */
  'arrow-right': {
    viewBox: 18,
    strokeWidth: 1.35,
    paths: ['M2.25 9H15M10.5 13.5L15 9L10.5 4.5'],
    figmaNodeId: '13:609',
  },
} as const satisfies Record<string, IconGlyph>;

export type IconName = keyof typeof iconRegistry;
