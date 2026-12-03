# Design system progress

Read this first in a new session. Last update: 2026-12-03.

## Current state
- Expo SDK 58 / RN 0.88.1 / React 19.3 / TS 6 strict app scaffolded in repo root (npm). Template demo removed; `src/app/index.tsx` is a temporary design-system smoke screen.
- Design system foundation in `src/design-system/` (tokens → themes → components → layouts, icons, fonts). See `docs/DESIGN_SYSTEM.md`, `docs/ARCHITECTURE.md`.
- Figma MCP connected (remote server `https://mcp.figma.com/mcp`, project `.mcp.json`). File `OFUtwecR8agRQOvjxKxjzt`. Index of real node IDs: `design/figma-links.md`.
- First component: **Button** (`atoms/Button`), 24 stories (`atoms-button--*`), 47 unit tests. QA fix loop 1 done; re-test pending.
- Storybook: native (`.rnstorybook`, route `/storybook`, enabled by `EXPO_PUBLIC_STORYBOOK_ENABLED=true`) and browser (`.storybook`, RN Web + Vite). Static browser build verified rendering. Dev server (`npm run storybook`, http://localhost:6006) verified rendering `atoms-button--large` on 2026-12-03 after adding shims in `.storybook/shims/` (see `.storybook/main.ts`).

## Completed (2026-12-03)
| Task | Files |
|---|---|
| Repo audit: no app, no git, kit only (agents, skills, prompts) | — |
| Expo app scaffold, `git init` (no commit) | package.json, app.json, tsconfig.json, metro.config.js, jest.config.js, eslint.config.js, expo-env.d.ts, .gitignore |
| Merged CLAUDE_DESIGN_ADDENDUM into new CLAUDE.md (imports AGENTS.md from Expo template) | CLAUDE.md |
| Agents hardened: Figma write tools disabled; QA agent cannot Edit | .claude/agents/*.md |
| Tokens from Figma (primitives, semantic light/dark, component tokens), theme factory, ThemeProvider, theme families + asset slots | src/design-system/tokens/*, themes/* |
| Fonts Lora / Inter / JetBrains Mono (native + web variant) | src/design-system/fonts.ts, fonts.web.ts, src/types/assets.d.ts |
| Icon system (arrow-right from Figma 13:609) | src/design-system/icons/*, design/assets/icons/arrow-right.svg |
| Breakpoints hook | src/design-system/layouts/* |
| Storybook native + web configs, shared decorator (fonts + theme + toolbar theme switch + Figma viewports) | .rnstorybook/*, .storybook/*, src/design-system/storybook/DesignSystemDecorator.tsx |
| Button (implementation-agent) + QA fixes | src/design-system/components/atoms/Button/* |
| Independent design QA (design-qa-agent) | reports/design-qa/2026-12-03-button.md |
| Figma links, token snapshot, reference renders, design manifest | design/figma-links.md, design/tokens/*, design/references/*, design/design-manifest.json |
| Docs | docs/*.md |

## Decisions
See `docs/ARCHITECTURE.md` (A1–A10). Additional:
- D1: `text.onStatus` token added for labels on status fills (dark value provisional) — QA BTN-QA-05, awaiting approval.
- D2: Button focus ring = outer 3 px outline (no layout shift) — awaiting approval vs Figma inner stroke.
- D3: Loading uses native ActivityIndicator scaled to 18 px slot instead of Figma "◌" placeholder — awaiting approval.
- D4: Button `small` = `medium` (Figma variant identical; 48 dp target).

## Verified results (commands actually run)
| Check | Result |
|---|---|
| `npx tsc --noEmit` | pass |
| `npx jest` | 1 suite, 47 tests pass |
| `CI=1 npx expo lint` | pass (0 problems) |
| `npm run build-storybook` | pass; story renders in headless Chrome (after BTN-QA-01 fix) |
| `npx expo export --platform ios --platform android` | pass (Storybook stripped: 2.7 MB vs 7.3 MB iOS bundle) |
| iPad simulator (Expo Go) | home screen renders correctly; `/storybook` route not visually verified |
| Android device/emulator | not run |

## Open user decisions
1. Approve Figma Button nodes (4:22803 … 4:22842, dark 4:23961) as baselines?
2. BTN-QA-04: offline button focusable + visible offline cue?
3. BTN-QA-05/06: approve provisional dark tokens (`text.onStatus`, `surface.soft`, `action.hover`, `text.onTeal`) and add them to Figma.
4. BTN-QA-07/08/09/11: arrow colour when disabled, focus ring geometry, spinner spec, secondary fill contrast.

## Next tasks
1. Re-run design-qa-agent on Button with the fixed browser build (fix loop 2 = last automatic loop).
2. Capture native Storybook screenshots (iOS + Android) for Button; navigate to `/storybook` manually in the app.
3. Export Mento mascot + logo from Figma pages 01/06 into `design/assets/`.
4. Next components in order: IconButton (4:22957), Badge (4:22939), Chip (4:22966), ProgressBar (4:22948), Input (4:22884), Card-based molecules, MobileNavigation (4:25527).
5. Add PL/EN i18n layer (Figma Preferences 38:3919) before screens.
6. Index tablet (4:13) and desktop (4:14) frames in figma-links.md.
