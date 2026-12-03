/**
 * Primitive tokens — raw, theme-independent values.
 *
 * Source of truth: Figma file OFUtwecR8agRQOvjxKxjzt
 *   - page "03 — Foundations & Design Tokens" (node 4:25619) → spacing / radius / sizes
 *   - page "05 — Colors & Themes" (node 4:25738) → light + dark color roles
 *   - variables resolved via get_variable_defs on nodes 4:22845, 4:23314, 4:23909
 * Snapshot of the captured values: design/tokens/figma-variables.snapshot.json
 *
 * Rules:
 *   - Components NEVER import primitives directly. They read semantic/component
 *     tokens from the active theme (useTheme()).
 *   - This file is platform-agnostic (no react-native imports) so a future web
 *     app can reuse it unchanged.
 */

export const palette = {
  // Ivory / parchment (light backgrounds)
  ivory50: '#FFFCF7',
  ivory100: '#FCF8F1',
  parchment200: '#F4E4C8',
  sand300: '#E8D8C4',
  sand400: '#C6B7A6',

  // Brass / copper (actions, accents)
  brass300: '#D5A452',
  brass500: '#B88136',
  copper600: '#96551F',
  copper700: '#854713',

  // Umber (ink)
  umber500: '#6E584B',
  umber900: '#382319',

  // Teal (navigation, focus)
  teal600: '#326F70',
  teal900: '#173D40',

  // Deep ink (dark mode surfaces)
  ink600: '#465856',
  ink800: '#2B3A38',
  ink900: '#1F2C2B',
  ink950: '#141E1E',

  // Status
  green200: '#ACD7B3',
  green700: '#356142',
  red200: '#FFB4A6',
  red700: '#973F35',
  blue200: '#A9C9F0',
  blue700: '#315F8A',
  violet200: '#D6BBF2',
  violet700: '#6A4E8F',

  // Effects
  brassHighlight: 'rgba(255, 220, 157, 0.65)',
  transparent: 'transparent',
} as const;

export type PaletteKey = keyof typeof palette;

/** Figma: "Spacing: 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64" */
export const spacing = {
  0: 0,
  4: 4,
  8: 8,
  12: 12,
  16: 16,
  20: 20,
  24: 24,
  32: 32,
  40: 40,
  48: 48,
  64: 64,
} as const;

/** Figma: "Radius: 4 · 8 · 12 · 16 · 20 · 24 · 32 · 999 (full)" */
export const radius = {
  4: 4,
  8: 8,
  12: 12,
  16: 16,
  20: 20,
  24: 24,
  32: 32,
  full: 999,
} as const;

/** Figma: "Target: 48 · icon: 24 · border: 1 · focus: 2 · elevation: 2 / 8" */
export const sizes = {
  touchTarget: 48,
  icon: 24,
  iconSmall: 18,
} as const;

export const borderWidth = {
  hairline: 1,
  focus: 2,
  /** Figma Button "State=Focused" draws a 3 px ring (node 4:22824). */
  focusRing: 3,
} as const;

/**
 * Elevation levels from Figma ("elevation: 2 / 8").
 * Expressed as RN `boxShadow` strings (supported on iOS, Android New Arch and web).
 * Shadow color is PROVISIONAL (not exposed as a Figma variable).
 */
export const elevation = {
  0: 'none',
  2: '0px 1px 2px 0px rgba(56, 35, 25, 0.12)',
  8: '0px 4px 8px 0px rgba(56, 35, 25, 0.12)',
} as const;

/** PROVISIONAL — no opacity scale defined in Figma yet. */
export const opacity = {
  disabled: 0.48,
  pressed: 0.88,
  scrim: 0.6,
} as const;

/**
 * Width breakpoints (logical px).
 * PROVISIONAL thresholds from the design-system skill; Figma frames confirm
 * mobile widths 360 / 390 / 393 / 430 (page 10, nodes 4:23986, 4:23314, 4:24062, 4:24139).
 */
export const breakpoints = {
  compact: 0,
  medium: 600,
  expanded: 1024,
} as const;

export const fontFamily = {
  /** Lora — expressive headings (Display, H1). */
  serifBold: 'Lora_700Bold',
  /** Inter — UI text. */
  sansRegular: 'Inter_400Regular',
  sansMedium: 'Inter_500Medium',
  sansSemiBold: 'Inter_600SemiBold',
  /** JetBrains Mono — code and technical examples. */
  monoRegular: 'JetBrainsMono_400Regular',
} as const;

/**
 * Type scale — values copied from Figma text styles "MF / *" (page 04, node 4:25635).
 * fontWeight is intentionally omitted: each weight is its own loaded font family,
 * which is the only reliable approach on Android.
 */
export const typeScale = {
  displayLarge: { fontFamily: fontFamily.serifBold, fontSize: 60, lineHeight: 68, letterSpacing: -1.6 },
  displayMedium: { fontFamily: fontFamily.serifBold, fontSize: 48, lineHeight: 56, letterSpacing: -1.2 },
  displaySmall: { fontFamily: fontFamily.serifBold, fontSize: 36, lineHeight: 44, letterSpacing: -0.6 },
  h1: { fontFamily: fontFamily.serifBold, fontSize: 32, lineHeight: 40, letterSpacing: -0.4 },
  h2: { fontFamily: fontFamily.sansSemiBold, fontSize: 24, lineHeight: 32, letterSpacing: -0.3 },
  h3: { fontFamily: fontFamily.sansSemiBold, fontSize: 20, lineHeight: 28, letterSpacing: -0.2 },
  h4: { fontFamily: fontFamily.sansSemiBold, fontSize: 18, lineHeight: 24, letterSpacing: 0 },
  titleLarge: { fontFamily: fontFamily.sansSemiBold, fontSize: 20, lineHeight: 28, letterSpacing: 0 },
  titleMedium: { fontFamily: fontFamily.sansSemiBold, fontSize: 16, lineHeight: 22, letterSpacing: 0 },
  titleSmall: { fontFamily: fontFamily.sansSemiBold, fontSize: 14, lineHeight: 20, letterSpacing: 0 },
  bodyLarge: { fontFamily: fontFamily.sansRegular, fontSize: 18, lineHeight: 28, letterSpacing: 0 },
  bodyMedium: { fontFamily: fontFamily.sansRegular, fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  bodySmall: { fontFamily: fontFamily.sansRegular, fontSize: 14, lineHeight: 20, letterSpacing: 0 },
  labelLarge: { fontFamily: fontFamily.sansSemiBold, fontSize: 16, lineHeight: 22, letterSpacing: 0 },
  labelMedium: { fontFamily: fontFamily.sansSemiBold, fontSize: 14, lineHeight: 20, letterSpacing: 0 },
  labelSmall: { fontFamily: fontFamily.sansSemiBold, fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
  caption: { fontFamily: fontFamily.sansMedium, fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
  code: { fontFamily: fontFamily.monoRegular, fontSize: 14, lineHeight: 22, letterSpacing: 0 },
  numeric: { fontFamily: fontFamily.sansSemiBold, fontSize: 28, lineHeight: 36, letterSpacing: -0.5 },
} as const;

export type TypeStyleName = keyof typeof typeScale;

export interface TypeStyle {
  readonly fontFamily: string;
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly letterSpacing: number;
}
