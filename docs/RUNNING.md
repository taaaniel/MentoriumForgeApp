# Running Mentorium Forge

## 1. Install
```bash
npm install
```
Requirements: Node 22+, a phone with **Expo Go** (SDK 58), or an iOS simulator / Android emulator.

## 2. App
```bash
npm start            # Metro + QR code
npm run ios          # iOS simulator
npm run android      # Android emulator
```
- **Physical iPhone / Android:** install Expo Go, connect the phone to the same Wi-Fi network as the computer and scan the QR code from the terminal (iPhone: Camera app, Android: Expo Go). Expo Go is enough for text chat and the other MVP features. System speech recognition in voice chat needs a native build that includes the `expo-speech-recognition` plugin. On the device, allow microphone access and, on iOS, speech recognition. Local iOS builds with Expo SDK 58 require Xcode 26.4 or newer.
- After changing `babel.config.js` or adding a migration, run `npx expo start --clear` once.
- Data is stored locally (SQLite `mentorium.db`); API keys live only in SecureStore.

## 3. AI configuration (in the app)
Onboarding → "AI provider" step, or **More → AI models and integrations** (Więcej → Modele AI i integracje):
1. Pick a provider type (OpenAI, Anthropic, Gemini, OpenRouter, Ollama, LM Studio, or a custom OpenAI-compatible endpoint).
2. Enter the API key (stored in SecureStore), choose a model ("Fetch models"), tap **Test connection**, and set it as default.
3. Voice chat uses system speech recognition by default. When it is unavailable you can opt in to **provider transcription**, which sends the recording to a configured provider that supports transcription (e.g. OpenAI).

### Local model (Ollama / LM Studio on your computer)
- **Ollama:** `OLLAMA_HOST=0.0.0.0 ollama serve`, then pull a model (`ollama pull <model>`, e.g. `gemma3:27b`). In the app: type Ollama, URL `http://<computer-IP>:11434/v1`, no key. On the iOS simulator `http://localhost:11434/v1` works.
- **LM Studio:** Developer → start the server and enable "Serve on Local Network". URL `http://<computer-IP>:1234/v1`.
- Computer IP on macOS: `ipconfig getifaddr en0`. Phone and computer must be on the same network, and the firewall must allow the port.
- iOS asks for local network access — allow it. Android has cleartext HTTP enabled for local networks.

## 4. Storybook
```bash
npm run storybook          # browser: http://localhost:6006
npm run build-storybook    # static build → storybook-static/
npm run storybook:ios      # on-device Storybook (route /storybook)
```

## 5. Tests and quality
```bash
npm run check      # typecheck + lint + unit/integration tests
npm test           # Jest only
npx expo lint --no-cache
```

## 6. Backup
More → Backup: export JSON (without API keys) and import (replaces all data after confirmation).
