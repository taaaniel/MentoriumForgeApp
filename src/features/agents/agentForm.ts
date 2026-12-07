import { z } from 'zod';

import type { Agent, AgentTemplate, AgentTemplateId, AppSkill, NewEntity } from '@/domain';

import { agentStrings as t } from './strings';

const templateIds = ['english-coach', 'frontend-interview', 'dotnet-mentor', 'study-assistant', 'custom'] as const;

/** Agent editor form (all text inputs as strings; converted on save). zod v4. */
export const agentFormSchema = z.object({
  templateId: z.enum(templateIds),
  name: z.string().trim().min(1, t.errors.nameRequired).max(60, t.errors.nameTooLong),
  description: z.string().max(300, t.errors.descriptionTooLong),
  instructions: z.string().trim().min(1, t.errors.instructionsRequired),
  providerId: z.string(),
  model: z.string(),
  voice: z.string(),
  language: z.string().trim().min(2, t.errors.languageRequired),
  difficulty: z.string(),
  sessionMinutes: z
    .string()
    .trim()
    .regex(/^\d{1,3}$/, t.errors.minutes)
    .refine((v) => Number(v) >= 1 && Number(v) <= 180, t.errors.minutes),
  goals: z.string(),
  gradingRules: z.string(),
  useGlobalMemory: z.boolean(),
  skillIds: z.array(z.string()),
});

export type AgentFormValues = z.infer<typeof agentFormSchema>;

/** "a, b\nc" → unique trimmed list. */
export function parseGoals(text: string): string[] {
  const seen = new Set<string>();
  return text
    .split(/[,\n]/)
    .map((g) => g.trim())
    .filter((g) => {
      const key = g.toLowerCase();
      if (!g || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export function emptyAgentForm(): AgentFormValues {
  return {
    templateId: 'custom',
    name: '',
    description: '',
    instructions: '',
    providerId: '',
    model: '',
    voice: '',
    language: 'pl-PL',
    difficulty: '',
    sessionMinutes: '15',
    goals: '',
    gradingRules: '',
    useGlobalMemory: true,
    skillIds: [],
  };
}

export function agentToForm(agent: Agent): AgentFormValues {
  return {
    templateId: agent.templateId,
    name: agent.name,
    description: agent.description,
    instructions: agent.instructions,
    providerId: agent.providerId ?? '',
    model: agent.model ?? '',
    voice: agent.voice ?? '',
    language: agent.language,
    difficulty: agent.difficulty,
    sessionMinutes: String(agent.sessionMinutes),
    goals: agent.goals.join(', '),
    gradingRules: agent.gradingRules,
    useGlobalMemory: agent.useGlobalMemory,
    skillIds: [...agent.skillIds],
  };
}

export function templateToForm(template: AgentTemplate, skills: readonly AppSkill[], keep?: Pick<AgentFormValues, 'providerId' | 'model'>): AgentFormValues {
  const slugs = new Set<string>(template.skillSlugs);
  return {
    templateId: template.templateId,
    name: template.name,
    description: template.description,
    instructions: template.instructions,
    providerId: keep?.providerId ?? '',
    model: keep?.model ?? '',
    voice: '',
    language: template.language,
    difficulty: template.difficulty,
    sessionMinutes: String(template.sessionMinutes),
    goals: template.goals.join(', '),
    gradingRules: template.gradingRules,
    useGlobalMemory: template.useGlobalMemory,
    skillIds: skills.filter((s) => slugs.has(s.slug)).map((s) => s.id),
  };
}

const orNull = (v: string) => (v.trim() ? v.trim() : null);

export function formToAgentInput(values: AgentFormValues): NewEntity<Agent> {
  return {
    templateId: values.templateId as AgentTemplateId,
    name: values.name.trim(),
    description: values.description.trim(),
    instructions: values.instructions.trim(),
    providerId: orNull(values.providerId),
    model: orNull(values.model),
    voice: orNull(values.voice),
    language: values.language.trim(),
    difficulty: values.difficulty.trim(),
    sessionMinutes: Number(values.sessionMinutes),
    goals: parseGoals(values.goals),
    gradingRules: values.gradingRules.trim(),
    useGlobalMemory: values.useGlobalMemory,
    skillIds: [...values.skillIds],
    archivedAt: null,
  };
}

/** Copy of an agent for "Duplikuj". */
export function cloneAgentInput(agent: Agent, suffix: string): NewEntity<Agent> {
  const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = agent;
  return { ...rest, name: `${agent.name}${suffix}`, goals: [...agent.goals], skillIds: [...agent.skillIds], archivedAt: null };
}
