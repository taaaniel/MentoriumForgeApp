# Architecture

## Stack (verified 2026-12-03 from package.json / package-lock.json)

| Item | Version |
|---|---|
| Expo SDK | 58.1.1 (`expo-router` 58.0.34, typed routes, React Compiler on) |
| React Native | 0.88.1 (New Architecture) |
| React | 19.3.0 |
| TypeScript | 6.0.3, `strict: true` |
| Storybook | 11.0.x — `@storybook/react-native` (on-device) + `@storybook/react-native-web-vite` (browser) |
| Tests | Jest 30 + `jest-expo` 58 + `@testing-library/react-native` 14 |
| Package manager | npm (`package-lock.json`) |
| Node | 22.18 (local) |

The repository previously contained only the design kit (agents, skills, prompts). The Expo app was scaffolded on 2026-12-03 with `create-expo-app` (default template); the template demo screens were removed and replaced by a minimal design-system smoke screen.

## Layout

```
src/
  app/                      Expo Router routes (screens only)
    _layout.tsx             fonts + ThemeProvider + Stack
    index.tsx               temporary smoke screen
    storybook.tsx           on-device Storybook route (bundled only when enabled)
  design-system/            reusable UI foundation (platform-agnostic tokens)
    tokens/                 primitives → semantic → component tokens
    themes/                 Theme type, createTheme, light/dark, ThemeProvider/useTheme
    components/atoms|molecules|organisms/
    icons/                  Icon + registry (Figma path data)
    layouts/                breakpoints (useBreakpoint)
    storybook/              shared Storybook decorator (fonts + theme)
    fonts.ts                Lora / Inter / JetBrains Mono loading
.rnstorybook/               native Storybook config (main, preview, generated storybook.requires.ts)
.storybook/                 browser Storybook config (RN Web + Vite)
design/                     Figma links, manifest, token snapshot, references, exported assets
docs/                       architecture, design system, guidelines, progress, QA status
reports/design-qa/          QA reports written by design-qa-agent
```

Application features live in `src/features/`, composed via `src/app-services/` over `src/domain/` and local SQLite repositories in `src/data/`. Voice and text use the same conversation service and message store. Voice input defaults to the OS recognizer via the Expo native plugin. The recognized text goes through the conversation service, and a settled voice turn refreshes the open chat from the message store. The flashcard UI delegates review scheduling and storage to the existing FSRS service and records study time in the activity repository when leaving the review screen. The Nauka tab owns a nested stack for `/learn` and `/flashcards/*`, so those routes share the main tab bar or tablet rail. The root navigation frame uses the same component on detail routes outside the tabs, preserving those routes’ stack history and providing direct links back to the main destinations.

## Decisions

| # | Decision | Reason |
|---|---|---|
| A1 | Tokens are TypeScript objects in `src/design-system/tokens` with no RN imports. | One source usable by native app and a future web app; type-safe. A DTCG JSON export can be generated later. |
| A2 | Three token layers: primitives → semantic (per mode) → component tokens derived from semantic. | Mirrors Figma's three local collections (node 4:25619). New themes supply only semantic colours. |
| A3 | `themeFamilies` registry + `Theme.assets` slots (mascot, wallpaper, civilization). | Future civilizations/wallpapers/mascots without changing components or learning data. |
| A4 | Each font weight is a separate family (`Inter_600SemiBold`, …), no `fontWeight` in tokens. | Reliable on Android; matches `@expo-google-fonts`. |
| A5 | Icons drawn with `react-native-svg` from path data copied verbatim from Figma exports; colour from tokens. | One glyph for every theme; no SVG transformer in Metro/Vite. |
| A6 | Gradients via `react-native-svg` `LinearGradient`; inner highlight via RN `boxShadow`. | Works identically on iOS, Android and react-native-web without extra native deps. |
| A7 | On-device Storybook behind `EXPO_PUBLIC_STORYBOOK_ENABLED` (Metro `withStorybook`) and an Expo Router `/storybook` route. | Storybook is stripped from normal app bundles; app entry stays `expo-router/entry`. |
| A8 | Stories are shared between native and browser catalogs (`src/**/*.stories.tsx`). | One set of stories; browser catalog enables screenshot QA without simulators. |
| A9 | Browser Storybook is a QA/catalog tool only. | No production web app in MVP scope. |
| A10 | `git init` executed (no commits). | The folder was not a repository; commits only on user request. |

## Native vs web
- Native fidelity (iOS/Android) must be verified on simulator/device screenshots; the browser catalog cannot certify native rendering.
- `src/app/storybook.tsx` imports `.rnstorybook`; with Storybook disabled Metro replaces it with a stub.
