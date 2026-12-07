import { requireOptionalNativeModule } from 'expo';
import type { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';

import { normalizeLanguageTag } from '../speechText';
import type { SystemSpeechInput } from '../types';

type SpeechModule = typeof ExpoSpeechRecognitionModule;

const unavailable = 'Systemowe rozpoznawanie mowy jest niedostępne. Użyj natywnej wersji Mentorium Forge i sprawdź ustawienia rozpoznawania mowy.';
const failed = 'System nie rozpoznał mowy. Spróbuj ponownie lub przejdź do czatu tekstowego.';
const stopTimeoutMs = 5_000;

type SpeechResult = { text: string } | { error: Error };
let activeModule: SpeechModule | null = null;

export class SystemSpeechRecognition implements SystemSpeechInput {
  private session: { finish: () => void; isActive: () => boolean; result: Promise<SpeechResult> } | null = null;

  constructor(private readonly module = requireOptionalNativeModule<SpeechModule>('ExpoSpeechRecognition')) {}

  getAvailability(): 'missing-module' | 'unavailable' | 'available' {
    if (!this.module) return 'missing-module';
    return this.module.isRecognitionAvailable() ? 'available' : 'unavailable';
  }

  async ensurePermission(): Promise<boolean> {
    const module = this.module;
    if (!module?.isRecognitionAvailable()) throw new Error(unavailable);
    const permission = await module.getPermissionsAsync();
    return permission.granted || (permission.canAskAgain && (await module.requestPermissionsAsync()).granted);
  }

  async start(language: string): Promise<void> {
    const module = this.module;
    if (!module || activeModule) throw new Error(unavailable);

    let finished = false;
    const isActive = () => !finished;
    let text = '';
    let error: Error | undefined;
    let resolveResult!: (result: SpeechResult) => void;
    let resolveStarted!: () => void;
    const result = new Promise<SpeechResult>((resolve) => { resolveResult = resolve; });
    const started = new Promise<void>((resolve) => { resolveStarted = resolve; });
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(startTimer);
      activeModule = null;
      subscriptions.forEach((subscription) => subscription.remove());
      resolveStarted();
      resolveResult(error ? { error } : { text });
    };
    const subscriptions = [
      module.addListener('start', () => {
        clearTimeout(startTimer);
        resolveStarted();
      }),
      module.addListener('result', (event) => {
        if (event.isFinal) text = event.results[0]?.transcript ?? text;
      }),
      module.addListener('nomatch', () => { text = ''; }),
      module.addListener('error', (event) => {
        if (event.error !== 'no-speech' && event.error !== 'aborted') error = new Error(failed);
      }),
      module.addListener('end', finish),
    ];
    const startTimer = setTimeout(() => {
      error = new Error(failed);
      try { module.abort(); } catch { /* The native session may already have ended. */ }
      finish();
    }, stopTimeoutMs);

    activeModule = module;
    this.session = { finish, isActive, result };
    try {
      module.start({
        lang: normalizeLanguageTag(language),
        maxAlternatives: 1,
        interimResults: false,
        continuous: false,
      });
    } catch (cause) {
      finish();
      this.session = null;
      throw cause;
    }
    await started;
  }

  async stop(): Promise<string> {
    const session = this.session;
    if (!session) return '';
    const timer = setTimeout(() => {
      if (!session.isActive()) return;
      try { this.module?.abort(); } catch { /* The native session may already have ended. */ }
      session.finish();
    }, stopTimeoutMs);
    try {
      if (session.isActive()) this.module?.stop();
      const result = await session.result;
      if ('error' in result) throw result.error;
      return result.text;
    } catch (error) {
      await this.cancel();
      throw error;
    } finally {
      clearTimeout(timer);
      if (this.session === session) this.session = null;
    }
  }

  async cancel(): Promise<void> {
    const session = this.session;
    if (!session) return;
    this.session = null;
    if (this.module && session.isActive()) {
      try { this.module.abort(); } catch { session.finish(); }
    }
    const timer = setTimeout(session.finish, stopTimeoutMs);
    await session.result;
    clearTimeout(timer);
  }
}
