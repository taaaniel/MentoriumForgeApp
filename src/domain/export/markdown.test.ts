import { SAMPLE_ENGLISH_ANALYSIS } from '../testing';
import type { Conversation, Message, SessionFeedback } from '../types';
import { conversationToMarkdown, safeNoteFileName } from './markdown';

const conversation: Conversation = {
  id: 'c1',
  agentId: 'a1',
  mode: 'text',
  status: 'analyzed',
  title: 'Podróże: "Paryż"',
  startedAt: '2026-01-05T09:00:00.000Z',
  endedAt: '2026-01-05T09:12:00.000Z',
  durationSec: 725,
  userComment: 'Fajna sesja',
  lessonPlanId: null,
};

const messages: Message[] = [
  { id: 'm1', conversationId: 'c1', role: 'assistant', content: 'Hi!\nHow are you?', status: 'complete', error: null, userComment: null, createdAt: '' },
  { id: 'm2', conversationId: 'c1', role: 'user', content: 'I have been to Paris last year', status: 'complete', error: null, userComment: 'Tu się pomyliłem', createdAt: '' },
];

const feedback: SessionFeedback = {
  id: 'f1',
  conversationId: 'c1',
  original: SAMPLE_ENGLISH_ANALYSIS,
  edited: { ...SAMPLE_ENGLISH_ANALYSIS, summary: 'EDITED summary' },
  userComment: 'OK',
  decisions: {},
  model: 'fake',
  createdAt: '',
  updatedAt: '',
};

describe('conversationToMarkdown', () => {
  const md = conversationToMarkdown({ conversation, agent: { name: 'English Coach', templateId: 'english-coach' }, messages, feedback });

  it('starts with valid-looking YAML front matter', () => {
    const [, front] = md.split('---\n');
    expect(md.startsWith('---\n')).toBe(true);
    expect(front).toContain('title: "Podróże: \\"Paryż\\""');
    expect(front).toContain('agent: "English Coach"');
    expect(front).toContain('duration_sec: 725');
    expect(front).toContain('mode: "text"');
    expect(front).toContain('  - "mentorium"');
    expect(front).toContain('  - "past-simple"');
    expect(front).toContain('score: 72');
    expect(front).toContain('  "grammar": 60');
    expect(front).toContain('feedback_edited: true');
  });

  it('contains all sections in order with the edited feedback', () => {
    const headings = md.split('\n').filter((l) => l.startsWith('## ')).map((l) => l.slice(3));
    expect(headings).toEqual([
      'Podsumowanie',
      'Mocne strony',
      'Błędy',
      'Luki w wiedzy',
      'Feedback (edytowany)',
      'Rekomendacje',
      'Komentarze użytkownika',
      'Plan następnej lekcji',
      'Transkrypcja',
    ]);
    expect(md).toContain('EDITED summary');
    expect(md).not.toContain(SAMPLE_ENGLISH_ANALYSIS.summary);
    expect(md).toContain('~~I have been to Paris last year~~ → **I went to Paris last year**');
    expect(md).toContain('Tu się pomyliłem');
    expect(md).toContain('> Hi!\n> How are you?');
  });

  it('works without feedback and builds a safe file name', () => {
    const plain = conversationToMarkdown({ conversation, agent: { name: 'X', templateId: 'custom' }, messages: [] });
    expect(plain).toContain('_brak wiadomości_');
    expect(plain).not.toContain('score:');
    expect(safeNoteFileName(conversation)).toBe('2026-01-05 Podróże Paryż.md');
  });
});
