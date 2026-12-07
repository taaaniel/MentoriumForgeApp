# Uruchamianie Mentorium Forge

## 1. Instalacja
```bash
npm install
```
Wymagania: Node 22+, telefon z aplikacją **Expo Go** (SDK 58) albo symulator iOS / emulator Androida.

## 2. Aplikacja
```bash
npm start            # Metro + kod QR
npm run ios          # symulator iOS
npm run android      # emulator Androida
```
- **iPhone / Android (fizyczny):** zainstaluj Expo Go, połącz telefon z tą samą siecią Wi-Fi co komputer, zeskanuj kod QR z terminala (iPhone: aparat, Android: Expo Go). Expo Go wystarcza do czatu tekstowego i pozostałych funkcji MVP. Systemowe rozpoznawanie mowy w czacie wymaga natywnego buildu aplikacji z pluginem `expo-speech-recognition`. Na urządzeniu zezwól aplikacji na użycie mikrofonu, a na iOS także na rozpoznawanie mowy. Lokalny build iOS z Expo SDK 58 wymaga Xcode 26.4 lub nowszego.
- Po zmianie `babel.config.js` lub migracji uruchom raz `npx expo start --clear`.
- Dane są lokalne (SQLite `mentorium.db`); klucze API tylko w SecureStore.

## 3. Konfiguracja AI (w aplikacji)
Onboarding → krok „Dostawca AI” albo **Więcej → Modele AI i integracje**:
1. Wybierz typ (OpenAI, Anthropic, Gemini, OpenRouter, Ollama, LM Studio, własny endpoint zgodny z OpenAI).
2. Wpisz klucz API (zapisywany w SecureStore), wybierz model („Pobierz modele”), **Testuj połączenie**, ustaw jako domyślny.
3. Czat głosowy domyślnie używa systemowego rozpoznawania mowy. Gdy systemowe rozpoznawanie jest niedostępne, można wybrać **Użyj transkrypcji dostawcy AI**. Ten tryb wysyła nagranie do skonfigurowanego dostawcy z obsługą transkrypcji, np. OpenAI.

### Model lokalny (Ollama / LM Studio na komputerze)
- **Ollama:** `OLLAMA_HOST=0.0.0.0 ollama serve`, pobierz model (`ollama pull <model>`). W aplikacji: typ Ollama, URL `http://<IP-komputera>:11434/v1`, bez klucza.
- **LM Studio:** Developer → włącz serwer i „Serve on Local Network”. URL `http://<IP-komputera>:1234/v1`.
- IP komputera: macOS `ipconfig getifaddr en0`. Telefon i komputer w tej samej sieci; zapora musi przepuszczać port.
- iOS zapyta o dostęp do sieci lokalnej — zezwól. Android ma włączony ruch HTTP (cleartext) dla sieci lokalnej.

## 4. Storybook
```bash
npm run storybook          # przeglądarka: http://localhost:6006
npm run build-storybook    # build statyczny → storybook-static/
npm run storybook:ios      # Storybook na urządzeniu (trasa /storybook)
```

## 5. Testy i jakość
```bash
npm run check      # typecheck + lint + testy jednostkowe/integracyjne
npm test           # tylko Jest
npx expo lint --no-cache
```

## 6. Kopia zapasowa
Więcej → Kopia zapasowa: eksport JSON (bez kluczy API) i import (zastępuje wszystkie dane po potwierdzeniu).
