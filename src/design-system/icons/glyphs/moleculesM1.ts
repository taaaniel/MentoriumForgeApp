import type { IconGlyph } from '../registry';

/**
 * Glyphs used by the M1 molecules (ListItem, SettingsItem) and their stories.
 * Path data, viewBox and stroke width are copied verbatim from the SVG export
 * in design/assets/icons/<name>.svg (exported 2026-12-03). `figmaNodeId` is the
 * master "Icon / <name>" component; the exported glyph is its instance inside
 * the Settings screen (4:23840).
 *
 * Pending: the lead merges this map into `iconRegistry` so `<Icon name="chevron-right" />` / `<Icon name="share" />` work.
 * Until then the molecules render it with react-native-svg directly.
 */
export const moleculesM1Glyphs = {
  /** "Icon / chevron" 13:614 — exported from I13:2714;13:615 (Settings row "Eksport danych" 13:2707). */
  'chevron-right': {
    viewBox: 18,
    strokeWidth: 1.35,
    paths: ['M6.75 3.75L12 9L6.75 14.25'],
    figmaNodeId: '13:614',
  },
  /** "Icon / share" 13:599 — exported at 27 px from I13:2708;13:600 (Settings row "Eksport danych" 13:2707). */
  share: {
    viewBox: 27,
    strokeWidth: 2.025,
    paths: ['M9 10.125H4.5V23.625H22.5V10.125H18M13.5 16.875V2.25M18 6.75L13.5 2.25L9 6.75'],
    figmaNodeId: '13:599',
  },
} as const satisfies Record<string, IconGlyph>;

export type MoleculesM1GlyphName = keyof typeof moleculesM1Glyphs;
