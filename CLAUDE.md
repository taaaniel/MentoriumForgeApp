# Mentorium Forge — Claude Code instructions

@AGENTS.md

## Product scope (current MVP)
- React Native + Expo (SDK 58), TypeScript strict. Targets: iOS, Android, phones and tablets.
- Local-first, no custom backend. No production web app yet — the browser Storybook is a component catalog only.
- Brand: Modern Minimal Steampunk. Cream/ivory backgrounds, brass accents, deep teal, dark brown, soft shadows, rounded components, restrained ornament. Mascot Mento: robot teacher in a top hat with an open book.

## Before you start
1. Read `docs/DESIGN_SYSTEM_PROGRESS.md` (current state, next tasks) and `docs/DESIGN_QA_STATUS.md`.
2. For UI work read `design/design-manifest.json` and `design/figma-links.md`.
3. Package manager: **npm** (`package-lock.json`). Add Expo-compatible deps with `npx expo install`.

## Design workflow (merged from CLAUDE_DESIGN_ADDENDUM.md)
- Figma file `OFUtwecR8agRQOvjxKxjzt` is the visual source of truth for approved frames. Concept boards and "27 — Archived Concepts" are references only. Never invent an alternative design; flag missing designs as pending approval.
- Use project skills (`design-system`, `figma-integration`, `storybook`, `design-qa`, `react-native-development`) and agents (`implementation-agent`, `design-qa-agent`).
- For every UI task: read approved Figma node → check existing components → implementation-agent implements reusable component + tokens → stories + tests → run checks → design-qa-agent audits independently → fixes → re-check (max **2** automatic fix loops, then ask the user) → update manifest and progress docs.
- Never let two agents edit the same files at the same time.
- The user approves new visual baselines. Never mark missing native verification as passed.
- Keep `design/design-manifest.json`, `docs/DESIGN_SYSTEM_PROGRESS.md` and `docs/DESIGN_QA_STATUS.md` current after every stage.
- Do not commit credentials, private transcripts or unauthorized changes.

## Code rules
- Design system lives in `src/design-system/` (tokens → themes → components → layouts). App code imports from `@/design-system`.
- Components read tokens via `useTheme()`; **no hex colours or brand values inside components**; no `any`; no rem/CSS-only styling; StyleSheet in `*.styles.ts`.
- Component folder: `Name.tsx`, `Name.types.ts`, `Name.styles.ts`, `Name.stories.tsx`, `Name.test.tsx`, `index.ts` (see `docs/COMPONENT_GUIDELINES.md`).
- Stories are shared by native (`.rnstorybook`) and browser (`.storybook`) catalogs: use only RN primitives, deterministic fixtures, no network/AI/real keys.
- Accessibility: 48 dp minimum targets, roles/states, stable accessible names, font scaling, long Polish strings.

## Commands
- `npm run check` — typecheck + lint + unit tests.
- `npm run storybook` — browser catalog on http://localhost:6006; `npm run build-storybook` — static build.
- `npm run storybook:ios` / `storybook:android` — on-device Storybook (route `/storybook`).
