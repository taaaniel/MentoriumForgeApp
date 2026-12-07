# MVP backlog

Status legend: ✅ done (verified) · 🟡 in progress · ⬜ todo · ⛔ blocked · 🧪 implemented, not verified on device.
Priority: the core learning loop (Etap 2) beats everything else.

## Etap 1 — Foundations
| # | Item | Status | Notes |
|---|---|---|---|
| 1.1 | Repo audit, Expo app, TS strict, lint, Jest | ✅ | commit 5368c61 |
| 1.2 | Design tokens, themes (light/dark), fonts, icons | ✅ | docs/DESIGN_SYSTEM.md |
| 1.3 | Storybook native + browser | ✅ | `npm run storybook` |
| 1.4 | Atoms: Button, IconButton, Badge, Chip, ProgressBar, Checkbox, RadioButton, Switch, Skeleton | 🧪 | tests pass; QA pending |
| 1.5 | Molecules: Input, ListItem, SettingsItem | 🧪 | tests pass; QA pending |
| 1.6 | Molecules: StatisticCard, ResourceBadge, EmptyState, ErrorMessage | 🟡 | implementation agent M2 |
| 1.7 | SQLite (expo-sqlite) + Drizzle schema, migrations, repositories, backup data part | 🟡 | data agent → `src/data/` |
| 1.8 | Navigation shell (tabs phone / rail tablet) | ⬜ | after 1.7 |
| 1.9 | Onboarding (welcome + Mento, profile, goals, AI provider, agents, reminders, permissions) | ⬜ | |
| 1.10 | Dashboard (plan, habits, quick start, reviews, goals, recommendations, activity, stats, streak) | ⬜ | |

## Etap 2 — First working AI scenario (PRIORITY)
| # | Item | Status | Notes |
|---|---|---|---|
| 2.1 | AI provider layer: OpenAI-compatible (OpenAI, OpenRouter, Ollama, LM Studio, custom), Anthropic, Gemini; SecureStore keys; test connection | 🟡 | AI agent → `src/ai/` |
| 2.2 | Provider settings UI (add/edit, key, base URL, model, params, test) | ⬜ | |
| 2.3 | Agent Manager (create/edit/delete/clone, model, voice, instructions, skills, memory, goals, length, level, grading) | ⬜ | domain templates 🟡 |
| 2.4 | English Coach + Frontend Interview Coach templates (+ .NET Mentor, Study Assistant) | 🟡 | domain agent |
| 2.5 | Text conversation with immediate persistence, retry, cancel, resume, comments | 🟡 | domain service; UI ⬜ |
| 2.6 | Session analysis (Zod-validated), editable feedback (original kept), suggestions accept/reject | 🟡 | domain service; UI ⬜ |
| 2.7 | Persistent memory (global/agent/conversation; mistakes, knowledge, goals, prefs, instructions) + manager UI | 🟡 | service; UI ⬜ |
| 2.8 | Context Builder with priorities + budget, Context Inspector UI | 🟡 | service; UI ⬜ |
| 2.9 | Next conversation uses previous plan/memory/mistakes (E2E test) | 🟡 | domain E2E test |

## Etap 3 — Voice
| 3.1 | STT → LLM → TTS pipeline (expo-audio record + provider STT / expo-speech TTS), push-to-talk, mute, voice picker | 🟡 | Chat integrated and automated test passes. Voice is configured by identifier. Picker and device verification pending. |
| 3.2 | Realtime interfaces only (no insecure auth without backend) | ⬜ | |

## Etap 4 — Learning engine
| 4.1 | Knowledge map (topics, mastery, history, links) | ✅ | Tables knowledge_topics/ratings (migration 0002_knowledge_map, schema v3), knowledgeService (auto-updates after analysis), /knowledge + /knowledge/[id]; Learn + Więcej entries. Figma 4:23786 is a prerequisite graph; list tree = pending design. |
| 4.2 | Mistake analysis, recommendations, adaptive plan | ⬜ | partly in 2.6 |
| 4.3 | Skill Manager UI (import SKILL.md, edit, versions, activate, assign, export) | ⬜ | parser in domain 🟡 |

## Etap 5 — Flashcards
| 5.1 | Decks/subdecks/tags, editor, proposals accept/reject, duplicates | 🧪 | Device verification pending. |
| 5.2 | FSRS (ts-fsrs installed) reviews: Again/Hard/Good/Easy, history, limits, retention | 🧪 | Review, undo and activity tested. Device verification pending. |
| 5.3 | Export TXT/CSV/TSV/JSON/Markdown, share sheet | 🧪 | Device share sheet verification pending. |

## Etap 6 — Planning & productivity
| 6.1 | Goals, milestones, habits, calendar, local notifications, quiet hours | ⬜ | |
| 6.2 | Statistics | ⬜ | |
| 6.3 | Markdown (Obsidian) conversation export | 🟡 | domain export |
| 6.4 | Backup / restore (validated, versioned, no secrets) | 🟡 | data part in data agent |

## Etap 7 — QA
| 7.1 | Unit + integration tests | 🟡 | ongoing |
| 7.2 | Maestro E2E flows | ⬜ | |
| 7.3 | iOS / Android / tablet device checks | ⬜ | |
| 7.4 | Accessibility + Design QA | ⬜ | Button QA report exists |
| 7.5 | Run instructions (README) | ⬜ | |
