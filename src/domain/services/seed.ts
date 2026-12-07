import type { Repositories } from '../repositories';
import type { Agent, AppSkill, Deck, Habit } from '../types';
import { AGENT_TEMPLATES, agentInputFromTemplate } from '../templates/agents';
import { BUILT_IN_SKILLS, BUILT_IN_SKILL_SLUGS } from '../templates/skills';
import { DomainError } from './common';
import { parseSkillMarkdown } from './skillParser';

export const DEFAULT_DECK_NAME = 'Ogólna';

export const DEFAULT_HABIT_TITLES = {
  english: 'Codzienna rozmowa po angielsku',
  frontend: 'Codzienna rozmowa kwalifikacyjna (frontend)',
  flashcards: 'Codzienna powtórka fiszek',
} as const;

export interface SeedResult {
  readonly skills: readonly AppSkill[];
  readonly agents: readonly Agent[];
  readonly habits: readonly Habit[];
  readonly defaultDeck: Deck;
  /** Number of entities created by this call (0 when already seeded). */
  readonly created: number;
}

/**
 * Idempotently creates built-in skills, the default agents, default habits and
 * the default deck. Matching keys: skill slug, agent templateId (including
 * archived agents — a user-archived default is not resurrected), habit title,
 * deck name. Existing entities are never overwritten (user edits survive).
 */
export async function ensureDefaults(repos: Repositories): Promise<SeedResult> {
  let created = 0;

  const skills: AppSkill[] = [];
  for (const slug of BUILT_IN_SKILL_SLUGS) {
    const existing = await repos.skills.getBySlug(slug);
    if (existing) {
      skills.push(existing);
      continue;
    }
    const parsed = parseSkillMarkdown(BUILT_IN_SKILLS[slug]);
    if (!parsed.ok) throw new DomainError('validation', `Built-in skill ${slug}: ${parsed.errors.join('; ')}`);
    skills.push(
      await repos.skills.create({
        slug: parsed.skill.slug,
        name: parsed.skill.name,
        description: parsed.skill.description,
        instructions: parsed.skill.instructions,
        metadata: parsed.skill.metadata,
        version: parsed.skill.version ?? 1,
        isActive: true,
        builtIn: true,
      }),
    );
    created += 1;
  }
  const skillIdBySlug = new Map(skills.map((s) => [s.slug, s.id]));

  const allAgents = await repos.agents.list({ includeArchived: true });
  const agents: Agent[] = [];
  for (const template of AGENT_TEMPLATES.filter((t) => t.seedByDefault)) {
    const existing = allAgents.find((a) => a.templateId === template.templateId);
    if (existing) {
      agents.push(existing);
      continue;
    }
    const skillIds = template.skillSlugs
      .map((slug) => skillIdBySlug.get(slug))
      .filter((id): id is string => id !== undefined);
    agents.push(await repos.agents.create(agentInputFromTemplate(template, skillIds)));
    created += 1;
  }
  const english = agents.find((a) => a.templateId === 'english-coach') ?? null;
  const frontend = agents.find((a) => a.templateId === 'frontend-interview') ?? null;

  const existingHabits = await repos.habits.list();
  const habits: Habit[] = [];
  const habitInputs: Omit<Habit, 'id' | 'createdAt'>[] = [
    {
      title: DEFAULT_HABIT_TITLES.english,
      agentId: english?.id ?? null,
      kind: 'conversation',
      targetMinutes: english?.sessionMinutes ?? 12,
      isActive: true,
      reminderTime: null,
    },
    {
      title: DEFAULT_HABIT_TITLES.frontend,
      agentId: frontend?.id ?? null,
      kind: 'conversation',
      targetMinutes: frontend?.sessionMinutes ?? 20,
      isActive: true,
      reminderTime: null,
    },
    {
      title: DEFAULT_HABIT_TITLES.flashcards,
      agentId: null,
      kind: 'flashcards',
      targetMinutes: 10,
      isActive: false,
      reminderTime: null,
    },
  ];
  for (const input of habitInputs) {
    const existing = existingHabits.find((h) => h.title === input.title);
    if (existing) {
      habits.push(existing);
      continue;
    }
    habits.push(await repos.habits.create(input));
    created += 1;
  }

  let defaultDeck = await findDefaultDeck(repos);
  if (!defaultDeck) {
    defaultDeck = await repos.flashcards.createDeck({ name: DEFAULT_DECK_NAME, parentId: null });
    created += 1;
  }

  return { skills, agents, habits, defaultDeck, created };
}

export async function findDefaultDeck(repos: Repositories): Promise<Deck | null> {
  const decks = await repos.flashcards.listDecks();
  return decks.find((d) => d.name === DEFAULT_DECK_NAME && d.parentId === null) ?? null;
}

/** Default deck, created on demand. */
export async function getOrCreateDefaultDeck(repos: Repositories): Promise<Deck> {
  return (await findDefaultDeck(repos)) ?? repos.flashcards.createDeck({ name: DEFAULT_DECK_NAME, parentId: null });
}
