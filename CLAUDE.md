# Mentorium Forge — Claude Code instructions

@AGENTS.md

## Product scope (current MVP)

- React Native + Expo (SDK 58), TypeScript strict.
- Targets: iOS, Android, phones and tablets.
- Local-first architecture.
- No custom backend.
- No production web application.
- Browser Storybook is a component catalog only.
- Advanced gamification is outside the current MVP scope.

Brand: Modern Minimal Steampunk. Cream/ivory backgrounds, brass accents, deep teal, dark brown, soft shadows, rounded components and restrained ornament.

Mascot Mento: robot teacher in a top hat with an open book.

## 1. Primary objective

Build a working mobile MVP of Mentorium Forge.

Prioritize:

1. AI agents and provider configuration.
2. Text and voice conversations.
3. Persistent memory.
4. Session analysis and editable feedback.
5. Personalized learning.
6. Flashcards and FSRS.
7. Goals, habits and reminders.
8. Data export and backup.

Do not prioritize advanced gamification over core learning functionality.

Do not repeatedly initialize existing infrastructure.

## 2. Context and token optimization

Treat context size, token consumption and agent execution as limited resources.

Mandatory rules:

- Never scan the entire repository before every task.
- Read only files directly relevant to the current task.
- Prefer targeted searches over reading complete directories.
- Do not repeatedly read files already available in the current context.
- Do not load all available skills automatically.
- Load only skills relevant to the current task.
- Do not invoke agents unnecessarily.
- Do not duplicate analysis already performed by another agent.
- Pass concise, task-specific context to subagents.
- Avoid sending complete conversation histories to subagents.
- Avoid unnecessary MCP calls.
- Retrieve only relevant Figma nodes.
- Reuse previously retrieved design information when its version is still valid.
- Avoid repeatedly retrieving identical screenshots.
- Use concise task summaries.
- Do not generate extensive explanations unless requested.
- Do not create unnecessary documentation.
- Do not repeat existing instructions in generated documents.
- Do not automatically execute unrelated audits.

Never reduce code quality, security, accessibility or required testing solely to save tokens.

## 3. Before starting a task

Identify the task category:

- Simple code change.
- Bug fix.
- UI component.
- Application screen.
- Business logic.
- Architecture.
- Integration.
- Design audit.

Read only the documentation relevant to that category.

For general application development:

- Read the relevant section of `docs/PROGRESS.md`.
- Check the current MVP backlog.
- Inspect relevant source files.

For UI development:

- Read relevant sections of `docs/DESIGN_SYSTEM_PROGRESS.md`.
- Inspect relevant entries in `design/design-manifest.json`.
- Read `design/figma-links.md` only when Figma access is required.
- Read `docs/DESIGN_QA_STATUS.md` when previous visual issues are relevant.

Do not repeat full project initialization.

Package manager: npm (`package-lock.json`).

Use `npx expo install` for Expo-compatible dependencies when appropriate.

Preserve existing dependencies and architecture unless a change is justified.

## 4. Model usage strategy

Prefer efficient models for routine operations.

Recommended model allocation:

- Sonnet: standard implementation, debugging, refactoring and component development.
- Haiku: simple analysis, file discovery, documentation updates and straightforward tasks.
- Opus: complex architecture, difficult debugging and significant technical decisions.

Do not use the most expensive available model for every operation.

Use configured agent models and available subscription capabilities.

Do not automatically switch models when the environment does not support it.

Never enable paid extra usage without user approval.

## 5. Agent orchestration

Available project agents include:

- implementation-agent
- design-qa-agent

Discover additional existing agents only when relevant.

### Main agent

Responsible for:

- Understanding the task.
- Selecting relevant skills.
- Coordinating implementation.
- Integrating results.
- Running required validation.
- Maintaining project progress.

### Implementation Agent

Use for:

- Complex UI components.
- New application screens.
- Multi-file implementation.
- Substantial refactoring.
- Design System development.

Do not invoke a separate implementation agent for trivial changes that the main agent can safely perform.

### Design QA Agent

Use for:

- Completed application screens.
- Significant visual changes.
- New reusable visual components.
- Design System milestones.
- Visual regression audits.
- User-requested design reviews.

Do not invoke Design QA for:

- Typo corrections.
- Business logic changes without visual impact.
- Database changes.
- API changes without visual impact.
- Documentation changes.
- Non-visual refactoring.

Design QA Agent must remain independent from implementation.

It must not modify production code or approved Figma designs.

Never allow multiple agents to edit the same files simultaneously.

Avoid nested agent delegation unless explicitly justified.

## 6. Skill loading strategy

Available project skills include:

- design-system
- figma-integration
- storybook
- design-qa
- react-native-development
- agent-workflow, if available

Use additional existing project skills when relevant.

Load skills selectively.

Examples:

Simple business logic:

- react-native-development

New UI component:

- design-system
- react-native-development
- storybook

New Figma-based screen:

- design-system
- figma-integration
- react-native-development
- storybook

Visual audit:

- design-qa
- figma-integration
- design-system

Do not load unrelated skills.

Do not recreate existing skills or agents.

Do not repeatedly read their complete instructions if they are already loaded into the active context.

## 7. Figma integration

Figma file:

`OFUtwecR8agRQOvjxKxjzt`

Figma is the visual source of truth for approved frames.

Concept boards and "27 — Archived Concepts" are references only.

Never invent alternative designs.

Flag missing designs as pending approval.

Use Figma MCP selectively.

Rules:

- Retrieve only the node relevant to the current task.
- Do not fetch the entire Figma file.
- Do not repeatedly retrieve identical screenshots.
- Reuse existing design tokens and approved assets.
- Check the local Design Manifest before requesting new Figma context.
- Cache relevant design information locally when appropriate and track its version.
- Refresh cached information when the approved design changes.
- Never fabricate Figma identifiers or visual verification results.

If Figma is unavailable, continue independent business logic tasks.

Mark affected visual work as pending verification.

## 8. Adaptive development workflow

Choose a workflow proportional to task complexity.

### Level 1 — Simple task

Examples:

- Typo correction.
- Small bug fix.
- Minor non-visual refactoring.
- Documentation update.
- Small TypeScript correction.

Workflow:

1. Inspect relevant files.
2. Implement the change.
3. Run relevant checks.
4. Report results.

No unnecessary subagents or Figma calls.

### Level 2 — Standard development

Examples:

- New business logic.
- New feature.
- Data persistence.
- AI provider integration.
- Small reusable component.

Workflow:

1. Load relevant skills.
2. Inspect relevant files.
3. Implement.
4. Add or update tests.
5. Run relevant checks.
6. Update progress if necessary.

Use agents only when their involvement adds measurable value.

### Level 3 — UI implementation

Examples:

- New application screen.
- Significant visual component.
- Major layout changes.

Workflow:

1. Read the approved Figma node.
2. Check existing components.
3. Load relevant skills.
4. Use implementation-agent where appropriate.
5. Implement using existing tokens.
6. Create or update Storybook stories.
7. Run tests.
8. Run design-qa-agent after the logical UI milestone.
9. Fix confirmed issues.
10. Re-check affected areas.
11. Update relevant documentation.

Maximum two automatic correction loops.

Do not rerun complete audits for minor corrections.

### Level 4 — Architecture and complex integration

Examples:

- Database architecture.
- Persistent Memory Engine.
- Context Builder.
- AI Provider abstraction.
- Voice Engine.
- FSRS.
- Significant architectural refactoring.

Workflow:

1. Analyze relevant architecture.
2. Identify constraints.
3. Prepare a concise implementation plan.
4. Delegate independent work when beneficial.
5. Implement incrementally.
6. Run appropriate integration tests.
7. Document significant decisions.

Use Opus only when available and justified.

## 9. Design System

Design system location:

`src/design-system/`

Architecture:

- tokens
- themes
- components
- layouts

Application code imports from:

`@/design-system`

Rules:

- Components read tokens via `useTheme()`.
- No hexadecimal colors or hardcoded brand values inside components.
- No `any`.
- No web-only rem units.
- No CSS-only styling.
- React Native StyleSheet in `*.styles.ts`.
- Reuse existing components.
- Avoid unnecessary abstractions.
- Preserve theme compatibility.
- Support future wallpapers, civilizations and mascot variations.

Component folder:

    Name/
        Name.tsx
        Name.types.ts
        Name.styles.ts
        Name.stories.tsx
        Name.test.tsx
        index.ts

Follow `docs/COMPONENT_GUIDELINES.md`.

## 10. Storybook

Maintain shared stories for:

- Native Storybook (`.rnstorybook`).
- Browser Storybook (`.storybook`).

Requirements:

- React Native primitives.
- Deterministic fixtures.
- No real AI API keys.
- No required network connections.
- No real external integrations.
- Meaningful component states.
- Light and dark themes.
- Responsive layouts.
- Long Polish strings.

Create or update stories when reusable components or their visual states change.

Do not unnecessarily rebuild the entire Storybook after every minor change.

Run relevant validation during development and full builds at appropriate milestones.

## 11. Accessibility

Maintain:

- Minimum 48 dp touch targets.
- Accessible roles.
- Accessible states.
- Stable accessible names.
- Font scaling.
- Support for long Polish strings.
- Appropriate contrast.
- Native platform conventions.
- Safe areas.

Accessibility requirements are not optional token-saving measures.

## 12. Design QA strategy

Perform Design QA after completing a coherent visual milestone.

Group related UI changes before requesting visual audits.

Avoid launching a full QA agent after every minor adjustment.

Compare equivalent:

- Viewports.
- Themes.
- Component states.
- Content.
- Font settings.

Use existing approved baselines when valid.

Only the user may approve new visual baselines.

Never mark missing native verification as passed.

Allowed statuses:

- PASS
- PASS WITH MINOR ISSUES
- FAIL
- NOT VERIFIED
- BLOCKED

Run no more than two automatic correction loops.

If issues remain, report them instead of entering an unlimited correction cycle.

## 13. Testing strategy

Run tests proportional to the change.

During implementation:

- Run targeted tests.
- Run relevant type checks.
- Run relevant lint checks.

At completed feature milestones:

- Run `npm run check`.
- Run required integration tests.
- Run appropriate Storybook validation.
- Run relevant Design QA.

Before declaring a release ready:

- Run the complete available test suite.
- Verify native iOS and Android behavior where supported.

Do not skip required tests.

Do not repeatedly run the entire suite when targeted checks are sufficient during intermediate development.

## 14. Progress and persistent project context

Maintain concise project documentation.

Primary development context:

- `docs/PROGRESS.md`
- `docs/MVP_BACKLOG.md`
- `docs/DECISIONS.md`

Visual development context:

- `docs/DESIGN_SYSTEM_PROGRESS.md`
- `docs/DESIGN_QA_STATUS.md`
- `design/design-manifest.json`

Update only documents affected by the completed work.

Do not rewrite entire documents.

Record:

- Completed work.
- Remaining work.
- Important decisions.
- Test results.
- Blockers.
- Next recommended task.

Keep progress entries concise.

Before ending a substantial session, leave enough information for another Claude Code session to resume without scanning the entire repository.

## 14a. Repository language

Everything committed to the repository is written in **English**: documentation (README, docs/, reports/), code, comments, commit messages and PR descriptions.

Exception: user-facing app copy (the localized UI text in `src/features/*/strings.ts`, prompts and templates the AI uses with the user) stays in the app's language (Polish for now). Comments may quote those Polish UI labels.

## 15. Security

- Never commit credentials.
- Never commit private transcripts.
- Never expose API keys in logs.
- Store secrets using appropriate secure storage.
- Do not export secrets.
- Do not make unauthorized changes.
- Preserve user modifications.
- Do not perform destructive operations without approval.
- Do not enable paid services or extra usage without approval.

## 16. Commands

- `npm run check` — typecheck, lint and unit tests.
- `npm run storybook` — browser component catalog.
- `npm run build-storybook` — static Storybook build.
- `npm run storybook:ios` — native iOS Storybook.
- `npm run storybook:android` — native Android Storybook.

Browser Storybook:

http://localhost:6006

Native Storybook route:

`/storybook`

Verify commands against the current package.json before using them.

## 17. Execution rules

When asked to implement a feature:

- Do not stop at planning.
- Do not repeatedly initialize existing infrastructure.
- Do not unnecessarily audit the entire project.
- Do not recreate working components.
- Do not invoke every available agent.
- Do not load every available skill.
- Make actual code changes.
- Validate the implementation.
- Preserve architectural consistency.
- Update relevant progress information.

Prioritize delivering small, working features over producing large amounts of planning and documentation.

Be efficient, autonomous and precise.

Build the application, not the process around the application.
