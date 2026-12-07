import type { Deck, Flashcard } from '../types';
import {
  csvField,
  deckPath,
  exportFlashcards,
  flashcardsToAnkiTxt,
  flashcardsToCsv,
  flashcardsToJson,
  flashcardsToMarkdown,
  flashcardsToTsv,
} from './flashcards';

const decks: Deck[] = [
  { id: 'd1', name: 'Angielski', parentId: null, createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'd2', name: 'Czasowniki', parentId: 'd1', createdAt: '2026-01-01T00:00:00.000Z' },
];

const card = (overrides: Partial<Flashcard>): Flashcard => ({
  id: 'c', deckId: 'd2', type: 'basic', front: 'go', back: 'iść', tags: [], status: 'active',
  sourceConversationId: null, codeLanguage: null, createdAt: '2026-01-02T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z',
  ...overrides,
});

const cards: Flashcard[] = [
  card({ id: 'a', front: 'go', back: 'iść, "chodzić"', tags: ['verbs', 'phrasal verbs'] }),
  card({ id: 'b', type: 'reversed', front: 'pies', back: 'dog', deckId: 'd1' }),
  card({ id: 'c', type: 'cloze', front: 'I {{c1::went}} to {{c2::Paris::city}}.', back: 'Past Simple' }),
  card({ id: 'd', type: 'code', front: 'Wynik?', back: 'const a = [1,\t2];\nconsole.log(a);', codeLanguage: 'typescript', tags: ['js'] }),
];
const input = { cards, decks, exportedAt: '2026-12-04T10:00:00.000Z' };

describe('flashcard export', () => {
  it('builds Anki deck paths', () => {
    expect(deckPath('d2', decks)).toBe('Angielski::Czasowniki');
    expect(deckPath('missing', decks)).toBe('Default');
  });

  it('writes Anki "Notes in Plain Text" with headers, note types, decks and quoted fields', () => {
    const lines = flashcardsToAnkiTxt(input).split('\n');
    expect(lines.slice(0, 5)).toEqual(['#separator:tab', '#html:false', '#notetype column:4', '#deck column:5', '#tags column:3']);
    expect(lines[5]).toBe('go\t"iść, ""chodzić"""\tverbs phrasal_verbs\tBasic\tAngielski::Czasowniki');
    expect(lines[6]).toBe('pies\tdog\t\tBasic (and reversed card)\tAngielski');
    expect(lines[7]).toBe('I {{c1::went}} to {{c2::Paris::city}}.\tPast Simple\t\tCloze\tAngielski::Czasowniki');
    expect(lines[8]).toBe('Wynik?\t"const a = [1,\t2];');
  });

  it('writes TSV with escaped tabs/newlines', () => {
    const lines = flashcardsToTsv(input).trimEnd().split('\n');
    expect(lines[0]).toBe('front\tback\ttags\ttype\tdeck\tcode_language');
    expect(lines).toHaveLength(5);
    expect(lines[4]).toBe('Wynik?\tconst a = [1,\\t2];\\nconsole.log(a);\tjs\tcode\tAngielski::Czasowniki\ttypescript');
  });

  it('writes RFC 4180 CSV', () => {
    expect(csvField('plain')).toBe('plain');
    expect(csvField('a,b')).toBe('"a,b"');
    expect(csvField('say "hi"')).toBe('"say ""hi"""');
    const csv = flashcardsToCsv(input);
    expect(csv.endsWith('\r\n')).toBe(true);
    const rows = csv.split('\r\n');
    expect(rows[0]).toBe('front,back,tags,type,deck,code_language');
    expect(rows[1]).toBe('go,"iść, ""chodzić""",verbs phrasal verbs,basic,Angielski::Czasowniki,');
    expect(csv).toContain('"const a = [1,\t2];\nconsole.log(a);"');
  });

  it('writes JSON', () => {
    const parsed = JSON.parse(flashcardsToJson(input)) as { format: string; decks: unknown[]; cards: { type: string; deck: string; codeLanguage: string | null }[] };
    expect(parsed.format).toBe('mentorium-forge-flashcards');
    expect(parsed.decks).toHaveLength(2);
    expect(parsed.cards[3]).toMatchObject({ type: 'code', deck: 'Angielski::Czasowniki', codeLanguage: 'typescript' });
  });

  it('writes Obsidian-friendly Markdown', () => {
    const md = flashcardsToMarkdown(input);
    expect(md.startsWith('---\ntitle: "Fiszki"\n')).toBe(true);
    expect(md).toContain('## Angielski / Czasowniki');
    expect(md).toContain('go\n?\niść, "chodzić"\n#verbs #phrasal-verbs');
    expect(md).toContain('pies\n??\ndog');
    expect(md).toContain('I ==went== to ==Paris==.\n\nPast Simple');
    expect(md).toContain('```typescript\nconst a = [1,\t2];\nconsole.log(a);\n```');
  });

  it('names files per format', () => {
    expect(exportFlashcards(input, 'anki-txt')).toMatchObject({ fileName: 'fiszki 2026-12-04.txt', mimeType: 'text/plain' });
    expect(exportFlashcards({ ...input, title: 'Moje: talie' }, 'csv').fileName).toBe('Moje talie 2026-12-04.csv');
  });
});
