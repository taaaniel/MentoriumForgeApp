---
name: figma-integration
description: Retrieve approved Figma nodes, variables, screenshots and assets for design-to-code handoff.
---
# figma-integration

Check actual MCP connection and available tools; never assume access. Request exact Figma link/node and approval status if missing. Retrieve get_design_context and get_screenshot; retrieve get_variable_defs and assets where supported. Use narrow nodes to limit context. Interpret generated React/Tailwind as design metadata, not native code. Map components and variants to existing source; preserve real node IDs, frame URL, design version, viewport, theme, state and story ID in design/design-manifest.json. Export approved logos and illustrations as suitable SVG/PNG; use local copies and record provenance. Do not flatten functional UI into screenshots. Do not upload secrets or user conversations. Read-only Figma by default; no changes or baseline approvals without explicit authorization. If MCP is absent, use supplied approved exports and mark token/structure verification unavailable. Concept boards are inspiration only until approved as baselines. Document blockers in docs/DESIGN_SYSTEM_PROGRESS.md.
