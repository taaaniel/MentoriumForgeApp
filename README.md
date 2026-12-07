# Mentorium Forge

Mobile MVP (Expo / React Native). **Jak uruchomić: [docs/RUNNING.md](docs/RUNNING.md).** Postęp: [docs/PROGRESS.md](docs/PROGRESS.md).

---

# Mentorium Forge design kit
Copy .claude/agents and .claude/skills into the existing repository (including hidden folders). Merge CLAUDE_DESIGN_ADDENDUM.md into existing CLAUDE.md, never replace it. Copy BOOTSTRAP_PROMPT.md and the manifest example. Start Claude Code from the repo root and ask it to execute BOOTSTRAP_PROMPT.md. Restart session if newly added agents/skills are not discovered. Use /design-system, /figma-integration, /storybook, /design-qa and /react-native-development as project skills. The lead can delegate to implementation-agent and design-qa-agent. This kit does not contain a running Storybook or a connected Figma project. Agent instructions restrict QA edits by convention; enforce permissions externally if strict read-only isolation is needed.

Docs: https://code.claude.com/docs/en/skills ; https://code.claude.com/docs/en/sub-agents ; https://developers.figma.com/docs/figma-mcp-server/ ; https://storybook.js.org/docs/get-started/frameworks/react-native-web-vite
