import type { Deck, Flashcard, FlashcardType, Id } from '../types';

/**
 * Flashcard EXPORT (one-way files for Anki, spreadsheets, Obsidian). This is not
 * a sync: nothing is read back and no scheduling state is merged. Pure functions.
 *
 * Cloze cards use Anki cloze syntax (`{{c1::answer::hint}}`) in every format
 * except Markdown, where deletions become Obsidian `==highlights==`.
 */

export type FlashcardExportFormat = 'anki-txt' | 'tsv' | 'csv' | 'json' | 'markdown';

export interface FlashcardExportInput {
  readonly cards: readonly Flashcard[];
  /** All decks (used for `Parent::Child` paths). */
  readonly decks: readonly Deck[];
  /** ISO timestamp recorded in JSON / Markdown headers. */
  readonly exportedAt: string;
  /** Markdown/JSON title (default 'Fiszki'). */
  readonly title?: string;
}

export interface FlashcardExportFile {
  readonly fileName: string;
  readonly mimeType: string;
  readonly content: string;
}

/** Anki note type names (stock note types). */
export const ANKI_NOTE_TYPES: Readonly<Record<FlashcardType, string>> = {
  basic: 'Basic',
  code: 'Basic',
  reversed: 'Basic (and reversed card)',
  cloze: 'Cloze',
};

/** 'Parent::Child' path (Anki deck separator); unknown deck → 'Default'. */
export function deckPath(deckId: Id, decks: readonly Deck[]): string {
  const byId = new Map(decks.map((d) => [d.id, d]));
  const names: string[] = [];
  const seen = new Set<Id>();
  let current = byId.get(deckId);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    names.unshift(current.name.replace(/::/g, ':'));
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return names.length > 0 ? names.join('::') : 'Default';
}

/** Anki tags are space-separated: spaces inside a tag become '_'. */
export function ankiTags(tags: readonly string[]): string {
  return tags
    .map((t) => t.trim().replace(/\s+/g, '_'))
    .filter(Boolean)
    .join(' ');
}

/* ───────────── Anki "Notes in Plain Text" (.txt) ───────────── */

/** Anki's importer accepts CSV-style double-quote quoting with any separator. */
function ankiField(value: string): string {
  return /["\t\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/**
 * Columns: 1 front (Text for cloze), 2 back (Back Extra for cloze), 3 tags,
 * 4 note type, 5 deck. `#html:false` → Anki escapes the text instead of
 * interpreting it as HTML.
 */
export function flashcardsToAnkiTxt(input: FlashcardExportInput): string {
  const header = ['#separator:tab', '#html:false', '#notetype column:4', '#deck column:5', '#tags column:3'];
  const rows = input.cards.map((c) =>
    [c.front, c.back, ankiTags(c.tags), ANKI_NOTE_TYPES[c.type], deckPath(c.deckId, input.decks)].map(ankiField).join('\t'),
  );
  return [...header, ...rows].join('\n') + '\n';
}

/* ───────────── TSV / CSV ───────────── */

const TABLE_COLUMNS = ['front', 'back', 'tags', 'type', 'deck', 'code_language'] as const;

function tableRow(card: Flashcard, decks: readonly Deck[]): string[] {
  return [card.front, card.back, card.tags.join(' '), card.type, deckPath(card.deckId, decks), card.codeLanguage ?? ''];
}

/** TSV cannot contain raw tabs/newlines: they are escaped as \t, \n, \r and \\. */
function tsvField(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\t/g, '\\t').replace(/\r/g, '\\r').replace(/\n/g, '\\n');
}

export function flashcardsToTsv(input: FlashcardExportInput): string {
  const lines = [TABLE_COLUMNS.join('\t'), ...input.cards.map((c) => tableRow(c, input.decks).map(tsvField).join('\t'))];
  return lines.join('\n') + '\n';
}

/** RFC 4180: quote fields with comma, quote, CR or LF; double inner quotes; CRLF line breaks. */
export function csvField(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function flashcardsToCsv(input: FlashcardExportInput): string {
  const lines = [TABLE_COLUMNS.join(','), ...input.cards.map((c) => tableRow(c, input.decks).map(csvField).join(','))];
  return lines.join('\r\n') + '\r\n';
}

/* ───────────── JSON ───────────── */

export const FLASHCARD_EXPORT_JSON_FORMAT = 'mentorium-forge-flashcards';

export function flashcardsToJson(input: FlashcardExportInput): string {
  const usedDecks = new Set(input.cards.map((c) => c.deckId));
  return (
    JSON.stringify(
      {
        format: FLASHCARD_EXPORT_JSON_FORMAT,
        version: 1,
        exportedAt: input.exportedAt,
        decks: input.decks
          .filter((d) => usedDecks.has(d.id))
          .map((d) => ({ id: d.id, name: d.name, path: deckPath(d.id, input.decks) })),
        cards: input.cards.map((c) => ({
          id: c.id,
          deck: deckPath(c.deckId, input.decks),
          type: c.type,
          front: c.front,
          back: c.back,
          tags: [...c.tags],
          status: c.status,
          codeLanguage: c.codeLanguage ?? null,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
        })),
      },
      null,
      2,
    ) + '\n'
  );
}

/* ───────────── Markdown (Obsidian) ───────────── */

const CLOZE_RE = /\{\{c\d+::([\s\S]*?)(?:::[\s\S]*?)?\}\}/g;

function obsidianTag(tag: string): string {
  return tag
    .trim()
    .replace(/::/g, '/')
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}/_-]/gu, '');
}

function fenced(text: string, language: string | null): string {
  return text.includes('```') ? text : `\`\`\`${language ?? ''}\n${text}\n\`\`\``;
}

/**
 * Obsidian note compatible with the Spaced Repetition plugin syntax:
 * `front\n?\nback` (basic), `??` (reversed), `==cloze==`. Grouped by deck.
 */
export function flashcardsToMarkdown(input: FlashcardExportInput): string {
  const title = input.title ?? 'Fiszki';
  const out: string[] = [
    '---',
    `title: ${JSON.stringify(title)}`,
    `exported: ${JSON.stringify(input.exportedAt)}`,
    `cards: ${input.cards.length}`,
    'tags: [flashcards]',
    '---',
    '',
    `# ${title}`,
  ];
  const groups = new Map<string, Flashcard[]>();
  for (const card of input.cards) {
    const path = deckPath(card.deckId, input.decks);
    groups.set(path, [...(groups.get(path) ?? []), card]);
  }
  for (const [path, cards] of groups) {
    out.push('', `## ${path.replace(/::/g, ' / ')}`);
    for (const card of cards) {
      out.push('');
      const lang = card.codeLanguage ?? null;
      if (card.type === 'cloze') {
        out.push(card.front.replace(CLOZE_RE, (_m, answer: string) => `==${answer}==`));
        if (card.back.trim()) out.push('', card.back);
      } else {
        const back = card.type === 'code' ? fenced(card.back, lang) : card.back;
        out.push(card.front, card.type === 'reversed' ? '??' : '?', back);
      }
      const tags = card.tags.map(obsidianTag).filter(Boolean);
      if (tags.length > 0) out.push(tags.map((t) => `#${t}`).join(' '));
    }
  }
  return out.join('\n') + '\n';
}

/* ───────────── Dispatcher ───────────── */

const FORMATS: Readonly<Record<FlashcardExportFormat, { ext: string; mime: string; render: (i: FlashcardExportInput) => string }>> = {
  'anki-txt': { ext: 'txt', mime: 'text/plain', render: flashcardsToAnkiTxt },
  tsv: { ext: 'tsv', mime: 'text/tab-separated-values', render: flashcardsToTsv },
  csv: { ext: 'csv', mime: 'text/csv', render: flashcardsToCsv },
  json: { ext: 'json', mime: 'application/json', render: flashcardsToJson },
  markdown: { ext: 'md', mime: 'text/markdown', render: flashcardsToMarkdown },
};

export function exportFlashcards(input: FlashcardExportInput, format: FlashcardExportFormat): FlashcardExportFile {
  const spec = FORMATS[format];
  const day = input.exportedAt.slice(0, 10);
  const base = (input.title ?? 'fiszki').replace(/[\\/:*?"<>|#^[\]]+/g, ' ').replace(/\s+/g, ' ').trim() || 'fiszki';
  return { fileName: `${base} ${day}.${spec.ext}`, mimeType: spec.mime, content: spec.render(input) };
}
