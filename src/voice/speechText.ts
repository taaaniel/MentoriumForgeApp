/**
 * Text preparation for TTS: strips Markdown the LLM may produce and splits long replies
 * into sentence-sized chunks (Android TTS rejects inputs above `maxSpeechInputLength`,
 * and shorter utterances make `stop()` and interruption feel immediate).
 */

/** Default upper bound of a single utterance (well below Android's ~4000 char limit). */
export const DEFAULT_MAX_CHUNK_LENGTH = 300;

/** Removes Markdown syntax that would otherwise be read aloud (`#`, `**`, backticks, links, tables). */
export function markdownToSpeech(markdown: string): string {
  return (
    markdown
      // fenced code blocks are not speakable — drop them
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/~~~[\s\S]*?~~~/g, ' ')
      // images ![alt](url) → alt, links [text](url) → text
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      // inline code `x` → x
      .replace(/`([^`]*)`/g, '$1')
      // headings, block quotes, list bullets, numbered lists at line start
      .replace(/^\s{0,3}#{1,6}\s+/gm, '')
      .replace(/^\s{0,3}>\s?/gm, '')
      .replace(/^\s*[-*+]\s+/gm, '')
      .replace(/^\s*(\d+)[.)]\s+/gm, '$1. ')
      // table pipes and separator rows
      .replace(/^\s*\|?[\s:-]*\|[\s|:-]*$/gm, '')
      .replace(/\|/g, ', ')
      // bold / italic / strike markers
      .replace(/(\*\*|__|~~)(.+?)\1/g, '$2')
      .replace(/(^|[\s(])[*_]([^*_\n]+)[*_](?=[\s).,!?:;]|$)/g, '$1$2')
      // horizontal rules
      .replace(/^\s*([-*_]\s*){3,}$/gm, '')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{2,}/g, '\n')
      .trim()
  );
}

/** Splits on sentence ends (. ! ? … followed by space) and on line breaks. */
function splitSentences(text: string): string[] {
  return text
    .split(/\n+/)
    .flatMap((line) => line.split(/(?<=[.!?…])\s+/))
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/** Hard-splits an over-long sentence on whitespace (or mid-word as a last resort). */
function splitLong(sentence: string, max: number): string[] {
  const parts: string[] = [];
  let rest = sentence;
  while (rest.length > max) {
    let cut = rest.lastIndexOf(' ', max);
    if (cut <= 0) cut = max;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest.length > 0) parts.push(rest);
  return parts;
}

/**
 * Splits `text` into utterances of at most `maxLength` characters, keeping sentences whole when
 * possible and merging short neighbouring sentences.
 */
export function chunkForSpeech(text: string, maxLength: number = DEFAULT_MAX_CHUNK_LENGTH): string[] {
  const max = Math.max(20, Math.floor(maxLength));
  const chunks: string[] = [];
  let current = '';
  for (const sentence of splitSentences(text)) {
    for (const piece of sentence.length > max ? splitLong(sentence, max) : [sentence]) {
      if (current.length === 0) current = piece;
      else if (current.length + 1 + piece.length <= max) current = `${current} ${piece}`;
      else {
        chunks.push(current);
        current = piece;
      }
    }
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

/** `en_US` / `EN-us` → `en-US`; `pl` → `pl`. */
export function normalizeLanguageTag(tag: string): string {
  const [lang, region, ...rest] = tag.trim().replace(/_/g, '-').split('-');
  if (!lang) return '';
  const parts = [lang.toLowerCase()];
  if (region) parts.push(region.length === 2 ? region.toUpperCase() : region);
  return [...parts, ...rest].join('-');
}

/** Primary language subtag: `en-US` → `en` (what Whisper's `language` field expects). */
export function primaryLanguage(tag: string): string {
  return normalizeLanguageTag(tag).split('-')[0] ?? '';
}
