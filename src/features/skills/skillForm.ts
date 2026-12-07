import type { AppSkill } from '@/domain';

import { skillStrings } from './strings';

const t = skillStrings.detail;

export interface MetadataRow {
  readonly key: string;
  readonly value: string;
}

export interface SkillDraft {
  readonly name: string;
  readonly description: string;
  readonly instructions: string;
  readonly metadata: readonly MetadataRow[];
}

/** Keys the editor manages separately (name/title/description/version live in their own fields). */
const RESERVED = new Set(['name', 'title', 'description', 'version']);
const KEY_RE = /^[a-z][a-z0-9_-]*$/;

export function draftFromSkill(skill: AppSkill): SkillDraft {
  return {
    name: skill.name,
    description: skill.description,
    instructions: skill.instructions,
    metadata: Object.entries(skill.metadata)
      .filter(([k]) => !RESERVED.has(k))
      .map(([key, value]) => ({ key, value })),
  };
}

export type SkillDraftErrors = Partial<Record<'name' | 'description' | 'instructions' | 'metadata', string>>;

export function validateSkillDraft(draft: SkillDraft): SkillDraftErrors {
  const errors: SkillDraftErrors = {};
  if (!draft.name.trim()) errors.name = t.nameRequired;
  if (!draft.description.trim()) errors.description = t.descriptionRequired;
  if (!draft.instructions.trim()) errors.instructions = t.instructionsRequired;
  if (draft.metadata.some((row) => !KEY_RE.test(row.key.trim()) || RESERVED.has(row.key.trim()))) {
    errors.metadata = t.metadataKeyInvalid;
  }
  return errors;
}

/** Metadata to persist: user rows + the identity keys kept in sync with the fields. */
export function draftMetadata(skill: AppSkill, draft: SkillDraft): Record<string, string> {
  const metadata: Record<string, string> = {};
  for (const row of draft.metadata) metadata[row.key.trim()] = row.value.trim();
  metadata.name = skill.slug;
  metadata.title = draft.name.trim();
  metadata.description = draft.description.trim();
  return metadata;
}
