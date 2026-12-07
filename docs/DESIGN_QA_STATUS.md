# Design QA status

Updated: 2026-12-03. Reports: `reports/design-qa/`. Statuses: PASS, PASS WITH MINOR ISSUES, FAIL, BLOCKED, NOT VERIFIED. Only the user approves baselines.

## Summary

| Component | Figma | Browser (RN Web) | iOS | Android | Baseline approved | Report |
|---|---|---|---|---|---|---|
| Button | 4:22845 | **BLOCKED → fixes applied, re-test pending** | NOT VERIFIED (smoke render only, see below) | NOT VERIFIED | No | `reports/design-qa/2026-12-03-button.md` |

## Button — audit 1 (design-qa-agent, 2026-12-03)

Browser was BLOCKED: the static Storybook rendered blank (`require is not defined` from `@expo-google-fonts` `.ttf` requires). Code/token review was completed.

| ID | Sev | Type | Status after fix loop 1 |
|---|---|---|---|
| BTN-QA-01 | Critical | Tooling | Fixed by lead: `src/design-system/fonts.web.ts` (direct `.ttf` imports) + Vite alias for `@react-native/assets-registry/registry` → `.storybook/shims/assets-registry.ts`. Static build renders (lead check: `atoms-button--primary` screenshot OK). **Re-test by QA pending.** `storybook dev` server: see Known issues. |
| BTN-QA-02 | Medium | Impl | Fixed (Large padding 16/16), unit test added. Re-test pending. |
| BTN-QA-03 | Medium | Impl | Fixed (`aria-busy`, `aria-disabled`). DOM check pending. |
| BTN-QA-04 | Medium | Impl + decision | Web hint exposed via `aria-describedby`. **Decision pending:** should Offline stay focusable / have a visible cue? |
| BTN-QA-05 | Medium | Decision | `text.onStatus` (dark #382319, provisional) vs Figma `text/onTeal`. Implementation is the accessible option. **Needs user/design approval + Figma variable.** |
| BTN-QA-06 | Low | Decision | Provisional dark `surface.soft`, `action.hover`. |
| BTN-QA-07 | Low | Decision | Disabled arrow colour: Figma #382319 vs impl `text.secondary`. |
| BTN-QA-08 | Low | Decision + impl | Impl part fixed (keyboard-only ring, kept while pressed). **Decision:** outer outline vs Figma inner stroke. |
| BTN-QA-09 | Low | Decision + impl | Spinner scaled to 18 px slot. **Decision:** spinner spec (Figma uses "◌" placeholder). |
| BTN-QA-10 | Low | Figma gap | Hover/pressed only designed for Primary. |
| BTN-QA-11 | Low | Decision | Secondary/disabled fill vs background contrast 1.18:1 / 1.43:1. |
| BTN-QA-12 | Low | Figma gap | Handoff lists IconOnly (= IconButton 4:22949); Figma label `nowrap` vs "wrap long copy". |

Automatic fix loops used: **1 of 2**. Remaining items are user decisions.

## Native evidence (lead, not an independent QA)
- `npx expo export --platform ios --platform android`: both bundle (app 2.7 MB iOS without Storybook; 7.3 MB with `EXPO_PUBLIC_STORYBOOK_ENABLED=true`).
- iPad (A16) simulator, iOS 26.1, Expo Go: home screen renders Lora/Inter fonts and the primary Button with gradient + arrow — `reports/design-qa/2026-12-03-native/ipad-home.png`.
- On-device Storybook route `/storybook`: bundles, but opening it via `xcrun simctl openurl exp://…/--/storybook` did not navigate — **not visually verified**.
- Android: no emulator run — NOT VERIFIED.

## Known issues
- `npm run storybook` (Vite dev server): FIXED 2026-12-03. Shims in `.storybook/shims/` (empty `ts-declarations/global`, react-native-svg `NativeSvg*Module` stub, `node:async_hooks` stub, ESM assets-registry) wired via a Vite resolve plugin + esbuild optimizeDeps plugin in `.storybook/main.ts`; `expo-modules-core`, `expo-font`, `expo-asset` excluded from pre-bundling. Verified: headless Chrome render of `atoms-button--large`, no console errors.


## 2026-12-04 — atoms & molecules audit 1
Report: `reports/design-qa/2026-12-04-atoms-molecules.md`. Fix loop 1 applied for DS-QA-01..09 (IconButton glyph layering, Input readonly on web, transparent tile PNGs, Space key on selection controls, Switch min width, EmptyState heading level, story widths, Badge web a11y, ListItem current/pressed). Web re-test: PENDING. iOS/Android: NOT VERIFIED. Open design decisions D01–D12 listed in the report.

## 2026-12-04 — atoms + molecules audit (reports/design-qa/2026-12-04-atoms-molecules.md)
- Web audit: 6 FAIL, 7 PASS WITH MINOR ISSUES, 3 PASS. iOS/Android NOT VERIFIED.
- Fix loop 1 applied for DS-QA-01..09 + BTN-QA-09 (unit-tested; browser re-capture pending in the grouped screen QA).
- Open user decisions: D01 unicode indicators (Checkbox/Radio/Switch), D02 Switch track, D03 Skeleton chip, D04 missing hover/pressed/disabled variants, D05 off-scale sizes (radius 10 etc.), D06 card vs tile, D07 EmptyState/ErrorMessage icons/colour, D08 control border contrast < 3:1, D09 Badge warning≈offline, D10 indeterminate ProgressBar, D11 RadioGroup, BTN-QA-04 offline button focusability.

## 2026-12-04 — screens audit (reports/design-qa/2026-12-04-screens.md), iOS simulator only
- FAIL: /agents, /conversation, /calendar, /flashcards; others PASS WITH MINOR ISSUES; populated feedback, review, Android, device, tablet NOT VERIFIED.
- Fix loop 1 applied (verified on simulator): Button arrow only on `primary` by default (cross-cutting, fixes "Wstecz →", calendar ‹/›, "Edytuj →", "Dodaj dostawcę →" …); app navigation hidden in `/conversation` (SCR-QA-05); Context Inspector renders Markdown as plain text (SCR-QA-08); single "Nowa fiszka" button (SCR-QA-15).
- Open (minor): SCR-QA-04 "Więcej" alone on a row, 10 memory filter chips density, 11 habit "Aktywny" pill, 13 calendar "+" / day cell size, 14 stats empty hint, 16 flashcards dark disabled contrast (re-capture).
- User decisions: SCR-QA-01 (Miasto tab/City card out of MVP; dashboard ring vs bar; /flashcards opens on decks vs review; agent card whole-card tap vs action buttons).
