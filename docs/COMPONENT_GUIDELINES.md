# Component guidelines

## Where components live
`src/design-system/components/{atoms,molecules,organisms}/<Name>/` — Atomic Design as a practical guide:
- **atoms**: Button, IconButton, Badge, Chip, Checkbox, Switch, ProgressBar, Skeleton …
- **molecules**: Input (label + field + helper), ListItem, SettingsItem, StatisticCard …
- **organisms**: AgentCard, Flashcard, MobileNavigation, NavigationRail, ConversationBubble groups …
Screens live in `src/app/` and compose design-system components; they do not define reusable UI.

## Folder standard
```
Button/
  Button.tsx          component (logic + JSX, no colours)
  Button.types.ts     exported prop types
  Button.styles.ts    createXStyles(theme) with StyleSheet.create + pure token resolvers
  Button.stories.tsx  CSF3 stories, shared native + web
  Button.test.tsx     jest-expo + Testing Library
  index.ts            public exports
```
Export the folder from the layer `index.ts`; app code imports from `@/design-system`.

## Rules
- TypeScript strict, no `any`, explicit exported prop types.
- Styles only from theme tokens (`useTheme()`); no hex, rgb or brand values in components; no rem/em/CSS strings except RN-supported `boxShadow`.
- `StyleSheet.create` in `*.styles.ts`; inline styles only for values computed at runtime.
- Reuse before creating: search `src/design-system` and the manifest first. No duplicates for stories.
- Accessibility: `accessibilityRole`, `accessibilityState`, stable `accessibilityLabel`, 48 dp min target (`theme.sizes.touchTarget`), allow font scaling, wrap long text.
- States to cover where applicable: default, hover (web), pressed, focused, disabled, loading, error, empty, offline, success, selected, dark, long text, large font.
- Platform differences must be explicit and documented in the component header comment.

## Stories
- `import type { Meta, StoryObj } from '@storybook/react-native'`; only RN primitives (stories run in both catalogs).
- `title: '<Layer>/<Name>'` → story ids like `atoms-button--primary`.
- `parameters.design = { type: 'figma', url }` + `parameters.figmaNodeId` for each variant.
- Theme: `parameters.theme = 'dark'` forces dark; otherwise the browser toolbar global applies.
- Viewports (browser): `mobile360`, `mobile390`, `mobile430`, `tablet`, `desktop`.
- Fixtures deterministic: fixed dates, fixed copy (PL default + EN story), no network, no AI, no timers, no random.

## Tests
- Behaviour: press handling, blocked states, accessibility state/name.
- Token compliance: resolver returns theme token values in light and dark.
- Run `npm test`; full gate `npm run check`.

## Definition of done
Approved Figma node referenced → tokens mapped → states implemented → stories → tests pass → manifest entry → independent design QA report → user approves baseline.
