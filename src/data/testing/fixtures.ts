/** Deterministic domain fixtures for data-layer tests (no secrets, no network). */
import type { NewEntity } from '@/domain/repositories';
import type {
  Agent,
  AiProviderConfig,
  AppSkill,
  Conversation,
  MemoryItem,
  SessionAnalysis,
} from '@/domain/types';

export const providerInput = (overrides: Partial<NewEntity<AiProviderConfig>> = {}): NewEntity<AiProviderConfig> => ({
  kind: 'openai',
  name: 'OpenAI',
  baseUrl: 'https://api.example.test/v1',
  defaultModel: 'model-a',
  params: { temperature: 0.7, maxTokens: 1024 },
  isDefault: false,
  ...overrides,
});

export const agentInput = (overrides: Partial<NewEntity<Agent>> = {}): NewEntity<Agent> => ({
  templateId: 'english-coach',
  name: 'English Coach',
  description: 'Rozmowy po angielsku — poziom B1–B2 → C1',
  instructions: '# Rules\nCorrect my mistakes gently.',
  providerId: null,
  model: null,
  voice: null,
  language: 'en-US',
  difficulty: 'B1–B2 → C1',
  sessionMinutes: 15,
  goals: ['fluency', 'phrasal verbs'],
  gradingRules: 'Score grammar and fluency.',
  useGlobalMemory: true,
  skillIds: [],
  archivedAt: null,
  ...overrides,
});

export const skillInput = (overrides: Partial<NewEntity<AppSkill>> = {}): NewEntity<AppSkill> => ({
  slug: 'english-coach',
  name: 'English Coach',
  description: 'Coaching skill',
  instructions: 'Be kind.',
  metadata: { author: 'mentorium', language: 'en' },
  version: 1,
  isActive: true,
  builtIn: true,
  ...overrides,
});

export const conversationInput = (
  agentId: string,
  overrides: Partial<Omit<Conversation, 'id'>> = {},
): Omit<Conversation, 'id'> => ({
  agentId,
  mode: 'text',
  status: 'active',
  title: 'Rozmowa o pracy',
  startedAt: '2026-01-01T10:00:00.000Z',
  endedAt: null,
  durationSec: 0,
  userComment: null,
  lessonPlanId: null,
  ...overrides,
});

export const memoryInput = (overrides: Partial<NewEntity<MemoryItem>> = {}): NewEntity<MemoryItem> => ({
  scope: 'global',
  agentId: null,
  conversationId: null,
  kind: 'fact',
  content: 'Uczę się angielskiego do pracy.',
  importance: 3,
  pinned: false,
  locked: false,
  status: 'active',
  source: 'user',
  occurrences: 1,
  ...overrides,
});

export const analysis: SessionAnalysis = {
  summary: 'Good session.',
  strengths: ['vocabulary'],
  mistakes: [{ original: 'I have went', correction: 'I have gone', explanation: 'Past participle', topic: 'Grammar > Perfect' }],
  repeatedMistakes: [],
  knowledgeGaps: ['present perfect'],
  recommendations: ['Review irregular verbs'],
  flashcards: [{ front: 'go → ?', back: 'gone', type: 'basic', tags: ['verbs'] }],
  goals: ['Use present perfect correctly'],
  memoryUpdates: [{ kind: 'mistake', scope: 'agent', content: 'went vs gone', importance: 4 }],
  nextLesson: { focus: 'Present perfect', topics: ['irregular verbs'], notes: 'Start with a quiz' },
  scores: { overall: 72, details: { grammar: 65, fluency: 80 } },
};
