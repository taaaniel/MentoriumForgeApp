import type { LlmProvider } from '../../ai/types';
import type { ResolveProvider } from '../services/llm';
import type { SessionAnalysis } from '../types';

/** Deterministic provider resolver for tests/Storybook. */
export function fixedResolveProvider(provider: LlmProvider, model = 'fake-model'): ResolveProvider {
  return async () => ({ provider, model, params: { temperature: 0.7 } });
}

/** A valid English Coach analysis used across tests and stories. */
export const SAMPLE_ENGLISH_ANALYSIS: SessionAnalysis = {
  summary: 'Rozmowa o podróżach. Dobra płynność, problemy z czasem Present Perfect.',
  strengths: ['Płynność wypowiedzi', 'Bogate słownictwo podróżnicze'],
  mistakes: [
    {
      original: 'I have been to Paris last year',
      correction: 'I went to Paris last year',
      explanation: 'Z określeniem czasu przeszłego (last year) używamy Past Simple, nie Present Perfect.',
      topic: 'Grammar > Present Perfect vs Past Simple',
    },
  ],
  repeatedMistakes: [],
  knowledgeGaps: ['Present Perfect vs Past Simple'],
  recommendations: ['Ćwicz zdania z "last year", "ago", "yesterday".'],
  flashcards: [
    { front: 'Byłem w Paryżu w zeszłym roku.', back: 'I went to Paris last year.', type: 'reversed', tags: ['past-simple'] },
    { front: 'It turns out that…', back: 'Okazuje się, że…', type: 'basic', tags: ['chunks'] },
  ],
  goals: ['Bezbłędnie używać Past Simple z określeniami czasu'],
  memoryUpdates: [
    { kind: 'mistake', scope: 'agent', content: 'Present Perfect z określeniem czasu przeszłego (last year)', importance: 4 },
    { kind: 'fact', scope: 'global', content: 'Użytkownik lubi podróże i planuje wyjazd do Japonii', importance: 3 },
    { kind: 'preference', scope: 'agent', content: 'Woli krótkie korekty bez długich wykładów', importance: 2 },
  ],
  nextLesson: {
    focus: 'Past Simple vs Present Perfect w opowiadaniu o podróżach',
    topics: ['Opowiadanie o wyjeździe', 'Określenia czasu: ago, last, since, for'],
    notes: 'Zacznij od pytania o podróż do Japonii.',
  },
  scores: { overall: 72, details: { grammar: 60, fluency: 80, vocabulary: 75 } },
};
