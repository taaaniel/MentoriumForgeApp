# Handover (read first)

Updated: 2026-12-07. Detailed log: `docs/PROGRESS.md`. Run guide: `docs/RUNNING.md`. Decisions: `docs/DECISIONS.md`.

## State
- Last commit: `4ee720b` on `main`, pushed to `origin/main` (github.com/taaaniel/MentoriumForgeApp). Working tree clean except this file. GitHub token is in the macOS keychain → `git push` works. Commit/push only when the user asks.
- Repo language: everything committed is in English (CLAUDE.md §14a); app UI copy stays Polish. README (English) shows English Figma designs from `docs/images/`.
- Gate: `CI=1 npm run check -- -- --watchman=false` → typecheck + lint + Jest **82 suites / 660 tests passing** (2026-12-04).
- Works in code + tests: design system (atoms/molecules/organisms), SQLite/Drizzle data + backup, AI providers (OpenAI-compatible incl. Ollama/LM Studio, Anthropic, Gemini), domain learning loop (conversation → analysis → editable feedback → memory → next lesson context), onboarding, dashboard, agents, chat (text + voice), feedback, context inspector, learn tab, flashcards + FSRS + Anki export, goals/habits/reminders/calendar/stats, settings (providers, memory, skills, profile/theme, backup).
- Voice: system speech recognition (`expo-speech-recognition`) by default → needs a native build (not Expo Go). Provider STT optional.

## Environment facts
- Local LLM: Ollama with `gemma3:27b` pulled; simulator URL `http://localhost:11434/v1`, physical phone `http://<Mac IP>:11434/v1` (`OLLAMA_HOST=0.0.0.0`). JSON mode verified.
- Xcode is 26.1.1; Expo SDK 58 local iOS builds need **Xcode 26.4+** → use Expo Go (text chat) or the EAS `preview` build (iOS IPA built; see PROGRESS).
- Simulator DB (for inspection): `find ~/Library/Developer/CoreSimulator/Devices/<udid>/data -name mentorium.db`.

## Known issues / follow-ups
- Device verification pending: microphone STT, share sheets, review undo, notifications.
- Metro file watching: watchman unavailable here → after code changes restart Metro with `--clear` (fast refresh may not pick changes up).
- Open user design decisions: see `docs/DESIGN_QA_STATUS.md` (D01–D11, BTN-QA-04).
- Contract follow-ups: `Goal.milestones`, quiet hours in profile (backup), `HabitRepository.delete`, non-versioned skill `setActive`, memory "archive" action, `Agent.sttProviderId/sttModel`.

## Next task (priority order)
1. User test of the full loop with Ollama `gemma3:27b` on the simulator (chat → end session → analysis → accept → next session); then check the populated knowledge map (`/knowledge`) and DB.
2. Figma designs are now in **English** — the app UI is still Polish. Decide with the user whether to add EN localisation (strings.ts per feature already isolated) and re-check screens against the English designs.
3. Remaining minor QA items SCR-QA-04/10/11/13/14/16; user decisions SCR-QA-01 (flashcards entry screen, agent card pattern, City tab out of MVP) and D01–D11.
4. Native learning-loop run on a physical iPhone (EAS `preview` build) + Maestro flow.

## Session log
- 2026-12-04 (Claude): created this handover; verified gate green (78/641). App runs in Expo Go on iPhone 16 Pro simulator (Metro :8091). Grouped screen Design QA started → `reports/design-qa/2026-12-04-screens.md`.
- 2026-12-04 (Claude): screens QA done; fix loop 1: Button arrow default only for primary, no nav bar in /conversation, plain-text Context Inspector, single "Nowa fiszka". Verified on simulator. Next: knowledge map.
- 2026-12-04 (Claude): knowledge map done — domain+data (migration 0002_knowledge_map, SCHEMA_VERSION 3, backup incl.), knowledgeService hooked into analyzeConversation, /knowledge + /knowledge/[id] UI, Learn/Więcej entries; gate green (82 suites/660 tests), iOS export OK.
- 2026-12-04 (Claude): knowledge map verified on simulator — migration 0002 applied to an existing DB (3 migrations, knowledge tables present), `/knowledge` renders its empty state. Populated tree NOT VERIFIED (needs an analysed session with Ollama).
- 2026-12-07 (Claude): committed + pushed MVP (`7df6f69`); English README with Figma designs (`bbf2649`, `4ee720b`); docs/RUNNING.md translated; CLAUDE.md §14a repo-language rule. Figma file switched to English designs by the user.
