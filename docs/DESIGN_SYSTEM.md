# Mentorium Forge Design System

Style: **Modern Minimal Steampunk** — ivory/cream backgrounds, brass accents, deep teal navigation, dark-brown ink, soft shadows, rounded shapes, minimal ornament. Figma file `OFUtwecR8agRQOvjxKxjzt` is the source of truth (links: `design/figma-links.md`).

## Token architecture

```
primitives.ts      raw values (palette, spacing, radius, sizes, borders, elevation, opacity, breakpoints, fonts, type scale)
      │  (never used by components directly)
semantic.ts        lightColors / darkColors — roles named after Figma variables (color/text/primary → text.primary)
      │
components.ts      createComponentTokens(semantic) → button, card … (Figma button/* and card/* variables)
      │
themes/            createTheme() → Theme { colors, typography, spacing, …, components, assets }
                   themeFamilies.mentorium = { light, dark }
```

Components call `useTheme()` and read `theme.colors.*`, `theme.typography.*`, `theme.components.<name>.*`.

### Primitives (from Figma 4:25619)
- Spacing: 0 · 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64
- Radius: 4 · 8 · 12 · 16 · 20 · 24 · 32 · full (999)
- Sizes: touch target 48 · icon 24 · small icon 18
- Border: hairline 1 · focus 2 · focus ring (button) 3
- Elevation: 2 / 8 (shadow colour provisional)
- Opacity: provisional (disabled 0.48, pressed 0.88, scrim 0.6)
- Breakpoints (provisional): compact < 600 ≤ medium < 1024 ≤ expanded

### Semantic colours

| Role | Light | Dark |
|---|---|---|
| background.default | #FCF8F1 | #141E1E |
| surface.default | #FFFCF7 | #1F2C2B |
| surface.elevated | #FFFCF7 | #2B3A38 |
| surface.soft | #F4E4C8 | #2B3A38 ⚠ provisional |
| text.primary | #382319 | #FCF8F1 |
| text.secondary | #6E584B | #C6B7A6 |
| text.onAction | #FFFCF7 | #382319 |
| text.onTeal | #FFFCF7 | #FFFCF7 ⚠ provisional |
| text.onStatus | #FFFCF7 | #382319 ⚠ provisional |
| border.subtle | #E8D8C4 | #465856 |
| action.primary | #854713 | #D5A452 |
| action.accent | #96551F | #D5A452 |
| action.hover | #382319 | #B88136 ⚠ provisional |
| action.brass | #B88136 | #B88136 |
| navigation.base | #173D40 | #173D40 |
| status.success / warning / error / info | #356142 / #854713 / #973F35 / #315F8A | #ACD7B3 / #D5A452 / #FFB4A6 / #A9C9F0 |
| feedback.focus | #326F70 | #A9C9F0 |
| resource.crystal | #6A4E8F | #D6BBF2 |

⚠ = no Figma value for that mode; listed in `provisionalSemanticTokens` and in `docs/DESIGN_QA_STATUS.md`. Must be confirmed by design before baseline approval.

### Typography (Figma "MF / *" styles, 4:25635)
Lora Bold for Display L/M/S (60/68, 48/56, 36/44) and H1 (32/40). Inter SemiBold for H2 24/32, H3 20/28, H4 18/24, Title L/M/S, Label L/M/S, Numeric 28/36. Inter Regular for Body L/M/S (18/28, 16/24, 14/20). Inter Medium Caption 12/16. JetBrains Mono Code 14/22.

### Component tokens
- **Button** (`4:22845`): radius full, min-height 48, gap 8, padding 16/12 (Large 16), icon 18, focus ring 3 px `feedback.focus`. Primary = vertical gradient `action.brass → action.accent (21%) → action.primary` + inset highlight `rgba(255,220,157,0.65)`; hover ends in `action.hover`; pressed = solid `action.primary`. Secondary/disabled/offline = `surface.soft`; outline = `surface.default` + 1 px `action.accent`; destructive = `status.error`; success = `status.success`.
- **Card**: radius 20, fill `surface.default`, border `border.subtle`, padding 16.

## Themes and future skins
`themeFamilies` maps a family id to `{ light, dark }`. To add a civilization theme: define `SemanticColors` for both modes, call `createTheme({ id, scheme, colors, assets: { mascot, wallpaper, civilization } })`, register the family, pass `family` to `ThemeProvider`. Components, stories and business logic stay untouched.

## Icons and assets
`<Icon name="arrow-right" color={theme.colors.text.primary} />`. Add glyphs to `icons/registry.ts` by copying path data verbatim from Figma SVG exports (keep the original in `design/assets/icons/`). Raster illustrations (mascot, city) go to `design/assets/*` with provenance, and are referenced through `Theme.assets` when theme-dependent.

## Responsive
`useBreakpoint()` → `compact` (phone: bottom navigation), `medium` (tablet: navigation rail / master-detail), `expanded` (large tablet, future desktop sidebar). Figma mobile widths: 360, 390, 393, 430.

## Accessibility baseline
48 dp targets, roles and states (`disabled`, `busy`, `selected`), stable accessible names, font scaling allowed, long Polish strings wrap, never colour alone for meaning, reduced motion respected, contrast verified per theme (gold text on ivory is not assumed accessible).
