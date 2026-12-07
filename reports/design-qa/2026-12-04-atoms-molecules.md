# Design QA — atoms + molecules (2026-12-04)

Auditor: design-qa-agent (independent, read-only). No source, story, token, manifest, docs or Figma changes were made. **No baseline approved.**

## Scope and method

- Components: atoms IconButton, Badge, Chip, ProgressBar, Checkbox, RadioButton, Switch, Skeleton; molecules Input, ListItem, SettingsItem, StatisticCard, ResourceBadge, EmptyState, ErrorMessage; Button re-test (BTN-QA-02/03/04/08/09).
- Build: `STORYBOOK_DISABLE_TELEMETRY=1 npx storybook build` (static, success), served on 127.0.0.1:6021, stopped afterwards.
- Screenshots: headless Chrome, DPR 2. Note: `--headless=new` enforces a **500 px minimum layout viewport**, so a 420 px window screenshot clips the right 80 px (first pass gave false "overflow" results and was discarded). All evidence was re-captured by loading each story in a **360 px wide iframe** (Figma Mobile 360, 4:23986) inside a wrapper page. Dark theme: `DarkTheme` stories plus `globals=theme:dark` for selected stories.
- DOM/ARIA: `--dump-dom` per story; measurements (box size, radius, padding) and behavioural probes (typing into Input, Space/Enter on Checkbox/Switch/Radio) via same-origin script pages in the scratchpad build (not in the repo).
- Figma (MCP, file `OFUtwecR8agRQOvjxKxjzt`, read-only): screenshots of component library 4:22795 and reference controls 13:758. Contrast computed from `src/design-system/tokens/primitives.ts` + `semantic.ts`.
- Platforms: **Web (RN-web 0.21.4, Chrome) only. iOS and Android: NOT VERIFIED.**

## Summary per component

| Component | Figma | Web | iOS | Android | Findings |
|---|---|---|---|---|---|
| IconButton | 4:22957 / 13:758 | **FAIL** | NOT VERIFIED | NOT VERIFIED | DS-QA-01 (High) |
| Badge | 4:22939 | PASS WITH MINOR ISSUES | NOT VERIFIED | NOT VERIFIED | DS-QA-08 |
| Chip | 4:22966 | PASS | NOT VERIFIED | NOT VERIFIED | — (decisions only) |
| ProgressBar | 4:22948 | PASS | NOT VERIFIED | NOT VERIFIED | — |
| Checkbox | 4:22897 | **FAIL** | NOT VERIFIED | NOT VERIFIED | DS-QA-04 |
| RadioButton | 4:22909 | PASS WITH MINOR ISSUES | NOT VERIFIED | NOT VERIFIED | DS-QA-04 (Space n/a for radio selection via Enter, see text) |
| Switch | 4:22921 | **FAIL** | NOT VERIFIED | NOT VERIFIED | DS-QA-04, DS-QA-05 |
| Skeleton | 4:22969 | PASS | NOT VERIFIED | NOT VERIFIED | — |
| Input | 4:22884 | **FAIL** | NOT VERIFIED | NOT VERIFIED | DS-QA-02 (High) |
| ListItem | 4:23032 | PASS WITH MINOR ISSUES | NOT VERIFIED | NOT VERIFIED | DS-QA-09 |
| SettingsItem | 4:23016 | PASS WITH MINOR ISSUES | NOT VERIFIED | NOT VERIFIED | DS-QA-05, DS-QA-09 |
| StatisticCard | 4:22988 / 13:1818 | **FAIL** (dark tile) | NOT VERIFIED | NOT VERIFIED | DS-QA-03, DS-QA-07 |
| ResourceBadge | 4:23028 / 13:1894 | **FAIL** (dark tile) | NOT VERIFIED | NOT VERIFIED | DS-QA-03, DS-QA-07 |
| EmptyState | 4:23020 | PASS WITH MINOR ISSUES | NOT VERIFIED | NOT VERIFIED | DS-QA-06 |
| ErrorMessage | 4:23024 | PASS WITH MINOR ISSUES | NOT VERIFIED | NOT VERIFIED | DS-QA-06 |
| Button (re-test) | 4:22845 | PASS WITH MINOR ISSUES (decisions open) | NOT VERIFIED | NOT VERIFIED | see Button re-test |

Light-theme visuals of Badge, Chip, ProgressBar, Checkbox/Radio/Switch rows, Skeleton, Input states, ListItem/SettingsItem, StatisticCard card, ResourceBadge card, EmptyState, ErrorMessage match the Figma library (4:22795) in colour roles, typography (Inter label/body/title styles), radius (10 controls / 12 field / 20 cards) and spacing. All interactive targets measured ≥ 48 px except DS-QA-05. Long Polish strings wrap correctly at 360 px in every component.

## Implementation defects

### DS-QA-01 — IconButton primary: glyph invisible (High)
- Component: IconButton, kind `primary` (Plus 13:761, Mic 13:765). Platform: Web (light + dark). Viewport 360.
- Figma: https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt?node-id=13-758
- Stories: `atoms-iconbutton--plus`, `atoms-iconbutton--mic`
- File: `src/design-system/components/atoms/IconButton/IconButton.tsx` (+ `IconButton.styles.ts`)
- Expected: ivory "+" / microphone glyph on brass gradient circle. Actual: empty brass circle. The glyph `<svg>` is in the DOM (stroke #FFFCF7) but is painted underneath the gradient and highlight layers: they are `position:absolute`, the glyph is a non-positioned in-flow element, and CSS paints positioned elements above in-flow ones regardless of DOM order. (Native z-order follows sibling order, so iOS/Android are probably fine — NOT VERIFIED.)
- Evidence: `reports/design-qa/2026-12-04-atoms-molecules/atoms-iconbutton--mic.png`, `atoms-iconbutton--plus-dark.png`, `sheet-atoms-iconbutton.png`; Figma `figma-13-758-reference-controls.png`.
- Fix: wrap `<Glyph>` in a `View` with `position: 'relative'` (e.g. new `styles.glyph = { position: 'relative', zIndex: 1 }`) or give the glyph Svg that style. Add a story/visual check that the primary glyph is visible.

### DS-QA-02 — Input is read-only on web in every state (High)
- Component: Input. Platform: Web.
- Figma: https://www.figma.com/design/OFUtwecR8agRQOvjxKxjzt?node-id=4-22884
- Stories: all `molecules-input--*` (probe on `--interactive` and `--default`)
- File: `src/design-system/components/molecules/Input/Input.tsx` (the `webAria` object)
- Expected: Default/Focused/Error/Success/Loading inputs editable. Actual: every `<input>` has `readonly=""`; probe: `readOnly=true`, `execCommand('insertText')` returns false, value unchanged. Cause: RN-web 0.21.4 `createDOMProps` sets `domProps.readOnly = true` whenever `aria-readonly` is **not null** (including `false`) on input elements (`node_modules/react-native-web/dist/modules/createDOMProps/index.js` lines 283–289). The component always passes `'aria-readonly': readOnly`.
- Fix: pass it only when true, e.g. `...(readOnly ? { 'aria-readonly': true } : null)` — or drop it, since the native `readOnly` attribute already exposes read-only. Add a web unit/interaction test that the default Input has no `readonly` attribute.

### DS-QA-03 — Raster pictograms have an opaque ivory background (Medium, dark theme)
- Components: StatisticCard tile (`icon`), ResourceBadge tile. Platform: Web dark (light hides it because the fill equals `surface.default` #FFFCF7). Native: same assets, expected same — NOT VERIFIED.
- Figma: 13:1818 (Dashboard stats), 13:1894 (City resources), dark dashboard 4:23909
- Stories: `molecules-statisticcard--compact` / `--dashboard-row`, `molecules-resourcebadge--*` tile stories, `molecules-resourcebadge--dark-theme`
- Files: `design/assets/icons/resource-{brass,crystal,fire,parchment}.png`, `city-{castle,progress}.png` (referenced by `src/design-system/assets/moleculesM2.ts`)
- Expected: glyph on the dark card. Actual: ivory square behind every glyph. All six PNGs have an opaque corner pixel rgba(255,252,247,255); the SVG exports next to them are transparent.
- Evidence: `molecules-statisticcard--compact-dark.png`, `molecules-resourcebadge--city-row-dark.png`.
- Fix: re-export the PNGs from the glyph master (13:707 etc.) with a transparent background (or rasterise the existing transparent SVGs), keep provenance notes in `moleculesM2.ts` / the icons README.

### DS-QA-04 — Space does not toggle Checkbox / Switch on web (Medium)
- Components: Checkbox, Switch (RadioButton shares the code). Platform: Web.
- Figma: 4:22897, 4:22921, 4:22909. Stories: `atoms-checkbox--interactive`, `atoms-switch--interactive`.
- File: `src/design-system/components/atoms/Checkbox/Checkbox.tsx` (`SelectionControl`)
- Expected (ARIA APG): Space toggles checkbox/switch; Space selects a radio. Actual (probe): focus + Space → `aria-checked` unchanged; Enter → toggles. RN-web's PressResponder only activates on Space for `role=button` / `<button>`; these controls render `div role=checkbox|switch|radio`.
- Fix: on web add `onKeyDown` to the Pressable: when `key === ' '` and not disabled, `preventDefault()` (stops page scroll) and call `handlePress()`. Add a web test.

### DS-QA-05 — Label-less Switch target is 38.8 px wide (Medium)
- Component: Switch (inside SettingsItem `control`). Platform: Web; same style on native.
- Figma: 4:22921 / SettingsItem 4:23016. Story: `molecules-settingsitem--with-switch`.
- File: `src/design-system/components/atoms/Checkbox/Checkbox.styles.ts` (`container`)
- Expected: ≥ 48 × 48 target. Actual: 38.8 × 48 (`[role=switch]` bounding box) when `label` is omitted.
- Evidence: `molecules-settingsitem--with-switch.png`.
- Fix: add `minWidth: theme.sizes.touchTarget` and `justifyContent: 'center'` to the selection-control container.

### DS-QA-06 — EmptyState / ErrorMessage titles render as `<h1>` (Medium, web)
- Components: EmptyState, ErrorMessage. Platform: Web.
- Stories: all `molecules-emptystate--*`, `molecules-errormessage--*`.
- File: `src/design-system/components/molecules/EmptyState/EmptyState.tsx` (`MessageCard`, title `Text accessibilityRole="header"`)
- Expected: card title as a lower-level heading inside the screen hierarchy. Actual: RN-web maps `header` without a level to `<h1 role="heading">`, so every card adds an extra page-level h1.
- Fix: set an explicit level, e.g. `role="heading"` + `aria-level={3}` (RN-web renders `<h3>`), or accept a `headingLevel` prop defaulting to 3. Native unaffected.

### DS-QA-07 — Row stories overflow at 360 px (Low, stories only)
- Stories: `molecules-statisticcard--dashboard-row` (third tile clipped), `molecules-resourcebadge--city-row` (fourth tile clipped).
- Files: `StatisticCard.stories.tsx`, `ResourceBadge.stories.tsx` (`width: 348` inside a 16 px padded frame).
- Fix: use `alignSelf: 'stretch'` / `width: '100%'` (or `maxWidth: 348`) so the row fits the frame at 360. Evidence: `molecules-statisticcard--dashboard-row.png`, `molecules-resourcebadge--city-row.png`.

### DS-QA-08 — Badge aria-label on a generic div (Low, web)
- File: `src/design-system/components/atoms/Badge/Badge.tsx`. RN-web drops `accessibilityRole="text"`, leaving `<div aria-label>` with no role (aria-label is prohibited on generic elements and ignored). The visible text is still read, so the default case works, but a custom `accessibilityLabel` is lost on web.
- Fix: on web omit `aria-label` when it equals `label`, or render the custom name as visually hidden text.

### DS-QA-09 — ListItem/SettingsItem "selected" uses `aria-current="true"` (Low, web)
- File: `src/design-system/components/molecules/ListItem/ListItem.tsx`. `aria-current` (current page/item in a set) fits a navigation row; for a selectable row `aria-pressed` or `aria-selected` inside a listbox fits better. Confirm intent with the lead; no change needed if "selected" means "current destination".

## Design decisions needed (not defects)

| ID | Component | Decision |
|---|---|---|
| DS-QA-D01 | Checkbox/Radio/Switch | Unicode indicators (☐ ☑︎ ○ ◉ ●) render as text glyphs in Chrome/macOS via system-font fallback (Inter has no ☐/☑): no tofu, no emoji. ☑︎ is forced to text presentation, so it looks like an outline box with a tick, while Figma renders ☑ in emoji style (grey filled box, white tick). ☐/☑ also look visually smaller than ○/◉. iOS/Android fallback fonts differ — NOT VERIFIED. Recommend drawn SVG indicators. Evidence: `atoms-checkbox--selected.png`, `sheet-atoms-checkbox.png`. |
| DS-QA-D02 | Switch | No track/thumb in Figma; glyph row only. Users may not recognise it as a switch. |
| DS-QA-D03 | Skeleton | Figma is a "— Loading" chip, not a shape placeholder; pulse 800 ms and min opacity are proposed. |
| DS-QA-D04 | All controls | Missing hover/pressed/focus/disabled+selected variants in Figma (focus ring reuses Button `feedback.focus`). ListItem/SettingsItem selected/disabled/pressed are provisional. |
| DS-QA-D05 | Radius 10, padding 14, gap 5, tile gap 2, tile min-height 83, leading 27 | Off-scale Figma metrics hard-coded as named constants; need tokens or snapping. |
| DS-QA-D06 | StatisticCard / ResourceBadge | Component card (4:22988 / 4:23028) vs screen tile (13:1818 / 13:1894) — two variants implemented; confirm both. Resource names other than "Mosiądz" are provisional copy. |
| DS-QA-D07 | EmptyState / ErrorMessage | No illustration/icon; ErrorMessage uses neutral card colours (no status/error), status carried by text; action spacing (8) not in Figma. |
| DS-QA-D08 | Input | Field boundary `border.subtle` vs field/background is 1.36:1 (light) and 1.92:1 (dark) — below WCAG 1.4.11 3:1 for identifying the control. Same for selection-control/Chip borders. Figma colours; needs design decision. Loading has no visual. Error+focused combination not designed. |
| DS-QA-D09 | Badge | Warning marker (copper700 #854713) and Offline marker (copper600 #96551F) are almost the same colour; meaning is carried by text, so acceptable but worth a decision. |
| DS-QA-D10 | ProgressBar | Track `surface.soft` vs container 1.22:1 (light); the fill vs track is 4.64:1, so it is fine. No indeterminate visual. |
| DS-QA-D11 | RadioButton | No RadioGroup (no `radiogroup`, no arrow-key movement) — needs a designed group molecule. |
| DS-QA-D12 | Catalog | The story frame only covers the content height (white below the frame), most visible in dark. Cosmetic, catalog only. |

Text contrast (all pass AA): light text.secondary/surface 6.49, accent/surface 5.67, accent/soft 4.64, error helper 6.44, success helper 6.75; dark text.secondary/surface 7.38, accent/surface 6.37, accent/soft 5.25, error 8.48–9.99, focus ring blue200/bg 9.97, teal600 focus (light) 5.44.

## Button re-test (BTN-QA-02/03/04/08/09)

| ID | Result (web) | Evidence |
|---|---|---|
| BTN-QA-02 | **Fixed.** Large measures 137.1 × 54, padding 16; Medium/Small 48, padding 12/16. | `atoms-button--large.png` |
| BTN-QA-03 | **Fixed.** Loading `<button aria-busy="true">`; others `aria-busy="false"`. | DOM dump |
| BTN-QA-04 | **Impl fixed, decision open.** Offline: `aria-describedby="mf-button-hint-…"`, `aria-disabled="true"`, but still `disabled` + `tabindex=-1`, so keyboard/SR users cannot reach the hint. Needs the user decision on focusable Offline. | DOM dump |
| BTN-QA-08 | Focused story shows the outer 3 px ring; keyboard-only `:focus-visible` logic present in code. Not tested interactively with a mouse. Geometry decision still open. | `sheet-atoms-button.png` |
| BTN-QA-09 | Spinner sits in the arrow slot at the right size. Spec decision still open. Note: the RN-web ActivityIndicator adds a nested `role="progressbar"` inside the button (harmless; could be `aria-hidden`). | `atoms-button--loading.png` |

## Evidence files (31)

`reports/design-qa/2026-12-04-atoms-molecules/`: 16 contact sheets `sheet-<component>.png` (every story at 360 px, including DarkTheme), Figma references `figma-4-22795-component-library.png` and `figma-13-758-reference-controls.png`, and individual evidence `atoms-iconbutton--mic.png`, `atoms-iconbutton--plus-dark.png`, `molecules-input--error.png`, `atoms-checkbox--selected.png`, `atoms-checkbox--disabled-selected.png`, `molecules-settingsitem--with-switch.png`, `molecules-statisticcard--compact-dark.png`, `molecules-resourcebadge--city-row-dark.png`, `molecules-statisticcard--dashboard-row.png`, `molecules-resourcebadge--city-row.png`, `molecules-emptystate--with-action-dark.png`, `atoms-button--large.png`, `atoms-button--loading.png`.

## Re-test plan

After the fixes, re-run the 360 px iframe capture for IconButton (primary), StatisticCard/ResourceBadge dark tiles, SettingsItem with-switch; repeat the Input typing probe and the Space-key probe; check the EmptyState/ErrorMessage heading tag. Native iOS/Android need an on-device Storybook pass. Automatic fix loops: this is audit 1 for these components.
