/**
 * SKILL.md parser/serialiser for in-app skills.
 *
 * Format: optional YAML front matter limited to flat `key: value` lines,
 * followed by a Markdown body. Skills are prompt text only — nothing is ever
 * executed. As defence in depth the parser strips executable-looking content:
 * front-matter keys such as `script`/`run`/`hooks`, `<script>` tags and shell
 * fenced code blocks. Everything stripped is reported in `warnings`.
 *
 * Front matter keys used by the app:
 *   name        – slug (required, `a-z0-9-`)
 *   title       – display name (optional, falls back to name)
 *   description – one-line description (required)
 *   version     – integer (optional)
 * Any other safe key is kept in `metadata`.
 */

export const MAX_SKILL_LENGTH = 50_000;

/** Front-matter keys that could describe something executable — always dropped. */
const EXECUTABLE_KEYS = new Set([
  'script',
  'scripts',
  'run',
  'exec',
  'command',
  'commands',
  'cmd',
  'hooks',
  'hook',
  'entrypoint',
  'shell',
  'allowed-tools',
  'tools',
  'postinstall',
  'preinstall',
]);

/** Fenced-code languages treated as executable and removed from the body. */
const EXECUTABLE_FENCE_LANGS = new Set([
  'bash',
  'sh',
  'zsh',
  'fish',
  'shell',
  'console',
  'shell-session',
  'powershell',
  'ps1',
  'pwsh',
  'cmd',
  'bat',
  'batch',
]);

export interface ParsedSkill {
  readonly slug: string;
  readonly name: string;
  readonly description: string;
  readonly version: number | null;
  readonly instructions: string;
  /** All safe front-matter values (including name/title/description). */
  readonly metadata: Readonly<Record<string, string>>;
  readonly warnings: readonly string[];
}

export type SkillParseResult =
  | { readonly ok: true; readonly skill: ParsedSkill }
  | { readonly ok: false; readonly errors: readonly string[] };

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const KEY_RE = /^([A-Za-z][A-Za-z0-9_-]*)\s*:\s*(.*)$/;

function unquote(value: string): string {
  const v = value.trim();
  if (v.length >= 2 && ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'")))) {
    const inner = v.slice(1, -1);
    return v.startsWith('"') ? inner.replace(/\\"/g, '"').replace(/\\\\/g, '\\') : inner.replace(/''/g, "'");
  }
  return v;
}

function sanitizeBody(body: string, warnings: string[]): string {
  let result = body.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, () => {
    warnings.push('Usunięto znacznik <script> z treści skilla.');
    return '';
  });
  result = result.replace(/^(```|~~~)[ \t]*([A-Za-z0-9_-]*)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, (block, _fence: string, lang: string) => {
    if (EXECUTABLE_FENCE_LANGS.has(lang.toLowerCase())) {
      warnings.push(`Usunięto blok kodu wykonywalnego (${lang}).`);
      return '';
    }
    return block;
  });
  return result.replace(/\n{3,}/g, '\n\n').trim();
}

export function parseSkillMarkdown(source: string): SkillParseResult {
  if (source.length > MAX_SKILL_LENGTH) {
    return { ok: false, errors: [`Skill jest za długi (maks. ${MAX_SKILL_LENGTH} znaków).`] };
  }
  const text = source.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const warnings: string[] = [];
  const metadata: Record<string, string> = {};
  let body = text;

  const fm = /^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(text);
  if (fm) {
    body = text.slice(fm[0].length);
    for (const rawLine of fm[1].split('\n')) {
      const line = rawLine.trimEnd();
      if (line.trim() === '' || line.trim().startsWith('#')) continue;
      const match = KEY_RE.exec(line);
      if (!match) {
        warnings.push(`Pominięto nieobsługiwaną linię front matter: "${line.trim().slice(0, 60)}".`);
        continue;
      }
      const key = match[1].toLowerCase();
      if (EXECUTABLE_KEYS.has(key)) {
        warnings.push(`Usunięto klucz wykonywalny "${key}" z front matter.`);
        continue;
      }
      metadata[key] = unquote(match[2]);
    }
  }

  const errors: string[] = [];
  const slug = (metadata.name ?? '').trim();
  if (!slug) errors.push('Brak pola "name" (slug) w front matter.');
  else if (!SLUG_RE.test(slug)) errors.push('Pole "name" musi być slugiem: małe litery, cyfry i myślniki.');
  const description = (metadata.description ?? '').trim();
  if (!description) errors.push('Brak pola "description" w front matter.');

  let version: number | null = null;
  if (metadata.version !== undefined) {
    const parsed = Number.parseInt(metadata.version, 10);
    if (Number.isFinite(parsed) && parsed > 0) version = parsed;
    else warnings.push('Pole "version" nie jest liczbą całkowitą — pominięto.');
  }

  const instructions = sanitizeBody(body, warnings);
  if (!instructions) errors.push('Treść skilla (instrukcje) jest pusta.');
  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    skill: {
      slug,
      name: (metadata.title ?? '').trim() || slug,
      description,
      version,
      instructions,
      metadata,
      warnings,
    },
  };
}

function quoteIfNeeded(value: string): string {
  const single = value.replace(/\s*\n\s*/g, ' ').trim();
  if (single === '' || /^[\s"'[{>|*&!%@`#-]|: | #|:$/.test(single)) {
    return `"${single.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  }
  return single;
}

export interface SerializableSkill {
  readonly slug: string;
  readonly name: string;
  readonly description: string;
  readonly instructions: string;
  readonly version?: number;
  readonly metadata?: Readonly<Record<string, string>>;
}

/** Serialises a skill back to SKILL.md (round-trips with `parseSkillMarkdown`). */
export function serializeSkillMarkdown(skill: SerializableSkill): string {
  const entries: [string, string][] = [
    ['name', skill.slug],
    ['title', skill.name],
    ['description', skill.description],
  ];
  if (skill.version !== undefined) entries.push(['version', String(skill.version)]);
  for (const [key, value] of Object.entries(skill.metadata ?? {})) {
    const k = key.toLowerCase();
    if (['name', 'title', 'description', 'version'].includes(k) || EXECUTABLE_KEYS.has(k)) continue;
    if (!/^[a-z][a-z0-9_-]*$/.test(k)) continue;
    entries.push([k, value]);
  }
  const front = entries.map(([k, v]) => `${k}: ${quoteIfNeeded(v)}`).join('\n');
  return `---\n${front}\n---\n\n${skill.instructions.trim()}\n`;
}
