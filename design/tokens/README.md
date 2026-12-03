# Design tokens

- `figma-variables.snapshot.json` — raw values captured from Figma variables (evidence).
- Code source of truth: `src/design-system/tokens/` (platform-agnostic TS, reusable by a future web app).

When Figma variables change: re-capture with Figma MCP `get_variable_defs`, diff against the snapshot, update tokens, update docs/DESIGN_SYSTEM.md.
