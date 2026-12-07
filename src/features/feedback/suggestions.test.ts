import type { SessionFeedback } from '@/domain';
import { SAMPLE_ENGLISH_ANALYSIS } from '@/domain/testing';

import { draftToAnalysis, parseScore } from './FeedbackEditor';
import { buildSuggestions, pendingCount, splitList } from './suggestions';

const base: SessionFeedback = {
  id: 'f1',
  conversationId: 'c1',
  original: SAMPLE_ENGLISH_ANALYSIS,
  edited: null,
  userComment: null,
  decisions: { 'memory:0': 'pending', 'flashcard:1': 'accepted', 'goal:0': 'rejected' },
  model: 'fake',
  createdAt: '2026-01-05T09:00:00.000Z',
  updatedAt: '2026-01-05T09:00:00.000Z',
};

describe('buildSuggestions', () => {
  it('lists only stored proposals with decisions', () => {
    const rows = buildSuggestions(base);
    expect(rows.map((r) => `${r.key}:${r.decision}`)).toEqual(['memory:0:pending', 'flashcard:1:accepted', 'goal:0:rejected']);
    expect(pendingCount(base)).toBe(1);
  });

  it('shows the edited text and marks it', () => {
    const edited = { ...SAMPLE_ENGLISH_ANALYSIS, goals: ['Mój cel'] };
    const rows = buildSuggestions({ ...base, edited });
    expect(rows.find((r) => r.key === 'goal:0')).toMatchObject({ title: 'Mój cel', edited: true });
  });
});

describe('feedback editor helpers', () => {
  it('parses scores 0–100 only', () => {
    expect(parseScore('72')).toBe(72);
    expect(parseScore('101')).toBeNull();
    expect(parseScore('x')).toBeNull();
  });

  it('merges a draft and rejects invalid scores', () => {
    const draft = {
      summary: ' Nowe ',
      overall: '80',
      details: { grammar: '70' },
      strengths: 'a\n\nb',
      knowledgeGaps: '',
      recommendations: 'r1',
      mistakes: [],
    };
    expect(draftToAnalysis(SAMPLE_ENGLISH_ANALYSIS, draft)).toMatchObject({
      summary: 'Nowe',
      strengths: ['a', 'b'],
      scores: { overall: 80, details: { grammar: 70 } },
    });
    expect(draftToAnalysis(SAMPLE_ENGLISH_ANALYSIS, { ...draft, overall: '-1' })).toBeNull();
    expect(splitList('a, b\nc')).toEqual(['a', 'b', 'c']);
  });
});
