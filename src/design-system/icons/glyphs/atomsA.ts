import type { IconGlyph } from '../registry';

/**
 * Glyphs used by IconButton (Figma "Circular controls" 13:760).
 * Path data, viewBox and stroke width are copied verbatim from the SVG exports
 * in design/assets/icons/<name>.svg (exported 2026-12-03). `figmaNodeId` is the
 * master "Icon / <name>" component; the exported glyph is its instance inside
 * the matching IconButton reference control.
 *
 * Pending: the lead merges this map into `iconRegistry` so `<Icon name="plus" />` works.
 */
export const atomsAGlyphs = {
  /** "Icon / plus" 13:539 — exported from I13:762;13:540 (IconButton / plus 13:761). */
  plus: {
    viewBox: 23,
    strokeWidth: 1.725,
    paths: ['M4.3125 11.5H18.6875M11.5 4.3125V18.6875'],
    figmaNodeId: '13:539',
  },
  /** "Icon / mic" 13:544 — exported at 32 px from I13:766;13:545 (IconButton / mic 13:765). */
  mic: {
    viewBox: 32,
    strokeWidth: 2.4,
    paths: [
      'M8 14.6667V16C8 18.1217 8.84285 20.1566 10.3431 21.6569C11.8434 23.1571 13.8783 24 16 24M16 24C18.1217 24 20.1566 23.1571 21.6569 21.6569C23.1571 20.1566 24 18.1217 24 16V14.6667M16 24V28M16 28H12M16 28H20M12 8C12 6.93913 12.4214 5.92172 13.1716 5.17157C13.9217 4.42143 14.9391 4 16 4C17.0609 4 18.0783 4.42143 18.8284 5.17157C19.5786 5.92172 20 6.93913 20 8V16C20 17.0609 19.5786 18.0783 18.8284 18.8284C18.0783 19.5786 17.0609 20 16 20C14.9391 20 13.9217 19.5786 13.1716 18.8284C12.4214 18.0783 12 17.0609 12 16V8Z',
    ],
    figmaNodeId: '13:544',
  },
  /** "Icon / x" 13:564 — exported from I13:770;13:565 (IconButton / x 13:769). */
  x: {
    viewBox: 23,
    strokeWidth: 1.725,
    paths: ['M5.75 5.75L17.25 17.25M17.25 5.75L5.75 17.25'],
    figmaNodeId: '13:564',
  },
  /** "Icon / repeat" 13:569 — exported from I13:774;13:570 (IconButton / repeat 13:773). */
  repeat: {
    viewBox: 23,
    strokeWidth: 1.725,
    paths: [
      'M18.6875 9.58333C19.0992 11.2666 18.9286 13.0396 18.2034 14.6134C17.4782 16.1872 16.2412 17.4689 14.6941 18.2496C13.1471 19.0302 11.3812 19.2637 9.68441 18.912C7.98762 18.5603 6.46002 17.6442 5.35068 16.313C4.24133 14.9818 3.61569 13.314 3.57574 11.5816C3.5358 9.84923 4.08392 8.1544 5.13073 6.77348C6.17754 5.39255 7.66129 4.40699 9.34007 3.97747C11.0188 3.54796 12.7936 3.69983 14.375 4.40833M14.8542 1.4375V6.0375H20.125',
    ],
    figmaNodeId: '13:569',
  },
  /** "Icon / check" 13:559 — exported from I13:778;13:560 (IconButton / check 13:777). */
  check: {
    viewBox: 23,
    strokeWidth: 1.725,
    paths: ['M4.3125 11.5L9.10417 16.2917L18.6875 6.70833'],
    figmaNodeId: '13:559',
  },
  /** "Icon / star" 13:659 — exported from I13:782;13:660 (IconButton / star 13:781). */
  star: {
    viewBox: 23,
    strokeWidth: 1.725,
    paths: [
      'M11.5 2.68333L14.1833 8.14583L20.2208 9.00833L15.8125 13.225L16.8667 19.1667L11.5 16.2917L6.13333 19.1667L7.1875 13.225L2.77917 9.00833L8.81667 8.14583L11.5 2.68333Z',
    ],
    figmaNodeId: '13:659',
  },
} as const satisfies Record<string, IconGlyph>;

export type AtomsAGlyphName = keyof typeof atomsAGlyphs;
