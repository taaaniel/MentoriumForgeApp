import { ENGLISH_COACH_TEMPLATE } from '@/domain';
import { createInMemoryRepositories } from '@/domain/testing';

import { agentFormSchema, cloneAgentInput, emptyAgentForm, formToAgentInput, parseGoals, templateToForm } from './agentForm';

describe('agent form', () => {
  it('validates required fields and minutes', () => {
    const result = agentFormSchema.safeParse({ ...emptyAgentForm(), sessionMinutes: '0' });
    expect(result.success).toBe(false);
    const paths = result.success ? [] : result.error.issues.map((i) => i.path.join('.'));
    expect(paths).toEqual(expect.arrayContaining(['name', 'instructions', 'sessionMinutes']));
  });

  it('accepts a template-based form and converts it to an agent input', () => {
    const values = templateToForm(ENGLISH_COACH_TEMPLATE, []);
    expect(agentFormSchema.safeParse(values).success).toBe(true);
    const input = formToAgentInput({ ...values, model: '  ', goals: 'A, b,\nA ,' });
    expect(input).toMatchObject({ templateId: 'english-coach', model: null, providerId: null, sessionMinutes: 12, archivedAt: null });
    expect(input.goals).toEqual(['A', 'b']);
  });

  it('parses comma separated goals without duplicates', () => {
    expect(parseGoals(' C1 , c1, Fluency ,')).toEqual(['C1', 'Fluency']);
  });

  it('clones an agent with a suffix', async () => {
    const repos = createInMemoryRepositories();
    const agent = await repos.agents.create(formToAgentInput(templateToForm(ENGLISH_COACH_TEMPLATE, [])));
    const copy = await repos.agents.create(cloneAgentInput(agent, ' (kopia)'));
    expect(copy.name).toBe('English Coach (kopia)');
    expect(copy.id).not.toBe(agent.id);
    expect(copy.instructions).toBe(agent.instructions);
  });
});
