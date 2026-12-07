import type { IconGlyph } from '../registry';

/**
 * Bottom navigation / rail glyphs. Path data copied verbatim from Figma SVG
 * exports (design/assets/icons/{home,robot,layers,menu}.svg, exported 2026-12-04).
 */
export const navigationGlyphs = {
  /** "Icon / home" 13:489 */
  home: {
    viewBox: 23,
    strokeWidth: 1.725,
    paths: ['M2.875 10.0625L11.5 2.875L20.125 10.0625M5.27083 9.10417V20.125H9.10417V14.375H13.8958V20.125H17.7292V9.10417'],
    figmaNodeId: '13:489',
  },
  /** "Icon / robot" 13:494 */
  robot: {
    viewBox: 23,
    strokeWidth: 1.725,
    paths: [
      'M11.5 2.875V6.70833M6.70833 11.5H6.7275M16.2917 11.5H16.3108M8.625 15.3333H14.375M2.875 10.5417V14.375M20.125 10.5417V14.375M6.70833 6.70833H16.2917C17.0542 6.70833 17.7854 7.01123 18.3246 7.5504C18.8638 8.08957 19.1667 8.82084 19.1667 9.58333V16.2917C19.1667 17.0542 18.8638 17.7854 18.3246 18.3246C17.7854 18.8638 17.0542 19.1667 16.2917 19.1667H6.70833C5.94584 19.1667 5.21457 18.8638 4.6754 18.3246C4.13623 17.7854 3.83333 17.0542 3.83333 16.2917V9.58333C3.83333 8.82084 4.13623 8.08957 4.6754 7.5504C5.21457 7.01123 5.94584 6.70833 6.70833 6.70833Z',
    ],
    figmaNodeId: '13:494',
  },
  /** "Icon / layers" 13:499 */
  layers: {
    viewBox: 23,
    strokeWidth: 1.725,
    paths: [
      'M1.91667 11.5L11.5 16.2917L21.0833 11.5M1.91667 15.3333L11.5 20.125L21.0833 15.3333M11.5 2.875L21.0833 7.66667L11.5 12.4583L1.91667 7.66667L11.5 2.875Z',
    ],
    figmaNodeId: '13:499',
  },
  /** "Icon / menu" 13:509 */
  menu: {
    viewBox: 23,
    strokeWidth: 1.725,
    paths: ['M3.83333 5.75H19.1667M3.83333 11.5H19.1667M3.83333 17.25H19.1667'],
    figmaNodeId: '13:509',
  },
} as const satisfies Record<string, IconGlyph>;
