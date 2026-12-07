<p align="center">
  <img src="docs/images/mento.png" alt="Mento — a robot teacher in a top hat holding an open book" width="180" />
</p>

<h1 align="center">Mentorium Forge</h1>

<p align="center"><em>Forge your mind. Build your world.</em></p>

<p align="center">
  A personal, mobile learning system with AI agents that <strong>remembers</strong> what you already know, <strong>analyses</strong> every session
  and <strong>adapts</strong> the next lesson. It runs locally on your phone — no account and no custom backend.
</p>

---

## What is Mentorium Forge

It is not just another chatbot. Mentorium Forge runs lessons with you (by text or voice), and after every session it:

1. **saves** the whole conversation as it happens (a lost connection never deletes history),
2. **analyses** the session: summary, strengths, mistakes with corrections, knowledge gaps, recommendations,
3. lets you **edit the feedback** (the original AI version is kept) and approve suggestions,
4. updates **persistent memory** — only with what you accept,
5. proposes **flashcards** from your mistakes and schedules them with **FSRS**,
6. plans the **next lesson**, which the following conversation really uses.

```
AI agent → conversation → saved history → session analysis → editable feedback
        → persistent memory + flashcards + knowledge map → personalised next lesson
```

### Built-in agents

| Agent | Purpose |
|---|---|
| **English Coach** | English conversation (B1–B2 → C1), chunks, short turns, mistakes corrected in Polish, then the correct sentence repeated in English. |
| **Frontend Interview Coach** | Junior/Mid/Senior interviews: JS, TS, React, Angular, RxJS, HTTP, security, performance, a11y, architecture. One question at a time, follow-up questions. |
| .NET Mentor, Study Assistant | Extra templates. You can create, clone and edit your own agents. |

The designs are in English; the app UI currently ships in Polish (English localisation is planned).

## Look and feel

**Modern Minimal Steampunk** style: cream backgrounds, brass and copper accents, deep teal, dark brown, rounded components.
The design was created in Figma and is the source of truth for the UI; the code uses design-system tokens (light and dark themes).

<table>
  <tr>
    <th>Dashboard — design (light)</th>
    <th>Dashboard — design (dark)</th>
  </tr>
  <tr>
    <td><img src="docs/images/figma-dashboard-light.png" alt="Dashboard design in Figma, light theme" width="300" /></td>
    <td><img src="docs/images/figma-dashboard-dark.png" alt="Dashboard design in Figma, dark theme" width="300" /></td>
  </tr>
</table>

**Key screens (design):**

<table>
  <tr>
    <th>Voice session</th>
    <th>Session report</th>
    <th>Learn</th>
    <th>Calendar</th>
  </tr>
  <tr>
    <td><img src="docs/images/figma-voice.png" alt="Voice session with the English Coach agent" width="190" /></td>
    <td><img src="docs/images/figma-feedback.png" alt="Session report with AI assessment, pending memory and a suggested flashcard" width="190" /></td>
    <td><img src="docs/images/figma-learn.png" alt="Learn hub with flashcards, knowledge map, goals and learning materials" width="190" /></td>
    <td><img src="docs/images/figma-calendar.png" alt="Calendar with planned learning sessions" width="190" /></td>
  </tr>
</table>

**Design system — Button (all variants from Figma):**

<img src="docs/images/figma-buttons.png" alt="Button variants: primary, secondary, outline, ghost, destructive and states" width="760" />

## Features (MVP)

- **Onboarding** with the Mento mascot: local profile, goals, AI provider, agents, reminders.
- **Dashboard**: today's plan, habits, quick start, learning streak, study time, AI recommendations.
- **AI providers (bring your own key)**: OpenAI, Anthropic Claude, Google Gemini, OpenRouter, **Ollama**, **LM Studio**, any OpenAI-compatible endpoint. Keys only in SecureStore. Connection test, per-agent model.
- **Text and voice conversations**: STT → LLM → TTS, push-to-talk, system speech recognition, retry and cancel replies, comments, resumable sessions.
- **Session analysis and editable feedback** (Zod-validated), accept/reject suggestions, forced repetition of topics.
- **Persistent memory** (global, agent, conversation; mistakes, knowledge, goals, preferences) with pinning and lock-against-overwrite.
- **Context Builder + Context Inspector** — see exactly what goes into the next lesson.
- **Flashcards + FSRS** (Again/Hard/Good/Easy), decks, cloze and code cards, export to Anki/CSV/TSV/JSON/Markdown.
- **Knowledge map** (e.g. Frontend → React → Rendering) with mastery level and next review date.
- **Goals, habits, local reminders, calendar, statistics.**
- **In-app skills** (SKILL.md import/export, versions), **Obsidian-compatible conversation export**, **backup** without secrets.

## Tech stack

React Native + **Expo SDK 58**, TypeScript (strict), Expo Router, **SQLite (expo-sqlite) + Drizzle ORM**, Zod, Zustand, ts-fsrs, expo-speech / expo-audio / expo-speech-recognition, Storybook (native and browser), Jest + Testing Library.

```
src/
  app/            Expo Router routes (thin)
  features/       screens and hooks (dashboard, conversation, feedback, flashcards, knowledge, …)
  domain/         pure TypeScript: model, ports, services (learning loop, memory, analysis, FSRS)
  data/           SQLite + Drizzle: schema, migrations, repositories, backup
  ai/             LLM provider adapters, STT, key vault
  voice/          voice pipeline
  design-system/  tokens, themes, atoms, molecules, organisms
```

Local-first architecture; the domain layer does not depend on React Native, so it can later run behind a backend (e.g. ASP.NET Core) or in a web app.

## Getting started

```bash
npm install
npm start          # Expo — scan the QR code with Expo Go
npm run ios        # iOS simulator
npm run check      # typecheck + lint + tests
npm run storybook  # component catalog: http://localhost:6006
```

Details (physical phone, local model via Ollama/LM Studio, AI provider setup, build with speech recognition): **[docs/RUNNING.md](docs/RUNNING.md)**.

## Documentation

| Document | Contents |
|---|---|
| [docs/HANDOVER.md](docs/HANDOVER.md) | Current state and next tasks |
| [docs/PROGRESS.md](docs/PROGRESS.md) | Progress log |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/DECISIONS.md](docs/DECISIONS.md) | Architecture and decisions |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Tokens, typography, colours |
| [docs/DESIGN_QA_STATUS.md](docs/DESIGN_QA_STATUS.md) | Figma conformance QA results |
| [design/figma-links.md](design/figma-links.md) | Figma nodes for screens and components |

## Status

MVP in active development. Runs on iOS (simulator, Expo Go, EAS build); verification on physical devices and Android is in progress.
Gamification (Mentorium City) is designed but out of MVP scope.
