import { createInMemoryRepositories } from '../testing';
import { detectAnswerCompletion, stripAnswerEndMarker } from './answerCompletion';
import { DomainError } from './common';
import { createFeedbackService } from './feedbackService';
import { createMemoryService } from './memoryService';
import { DEFAULT_HABIT_TITLES, ensureDefaults } from './seed';

describe('ensureDefaults', () => {
  it('is idempotent and seeds skills, agents, habits and deck', async () => {
    const repos = createInMemoryRepositories();
    const first = await ensureDefaults(repos);
    expect(first.skills).toHaveLength(7);
    expect(first.agents.map((a) => a.templateId)).toEqual(['english-coach', 'frontend-interview']);
    const english = first.agents[0];
    const englishHabit = first.habits.find((h) => h.title === DEFAULT_HABIT_TITLES.english);
    expect(englishHabit?.agentId).toBe(english.id);
    expect(first.habits.find((h) => h.kind === 'flashcards')?.isActive).toBe(false);
    expect(english.skillIds.length).toBeGreaterThan(0);

    const second = await ensureDefaults(repos);
    expect(second.created).toBe(0);
    expect(await repos.agents.list()).toHaveLength(2);
    expect(await repos.habits.list()).toHaveLength(3);
    expect(await repos.flashcards.listDecks()).toHaveLength(1);
  });

  it('does not resurrect an archived default agent', async () => {
    const repos = createInMemoryRepositories();
    const { agents } = await ensureDefaults(repos);
    await repos.agents.archive(agents[0].id);
    await ensureDefaults(repos);
    expect(await repos.agents.list({ includeArchived: true })).toHaveLength(2);
  });
});

describe('memoryService', () => {
  it('merges repeated mistakes on approve and keeps locked items safe from AI', async () => {
    const repos = createInMemoryRepositories();
    const memory = createMemoryService(repos);
    const existing = await memory.add({ scope: 'global', kind: 'mistake', content: 'He go to work' });
    const proposal = await repos.memory.create({
      scope: 'agent',
      agentId: 'a1',
      conversationId: 'c1',
      kind: 'mistake',
      content: 'he go to work!',
      importance: 3,
      pinned: false,
      locked: false,
      status: 'proposed',
      source: 'ai',
      occurrences: 1,
    });
    const approved = await memory.approve(proposal.id);
    expect(approved.id).toBe(existing.id);
    expect(approved.occurrences).toBe(2);
    expect((await repos.memory.get(proposal.id))?.status).toBe('archived');

    await memory.setLocked(existing.id, true);
    expect(await memory.recordAiMistakeOccurrence(existing.id)).toBe(false);
    // the user can still edit locked items
    expect((await memory.edit(existing.id, { content: 'He goes to work' })).content).toBe('He goes to work');
  });

  it('filters, searches, pins and validates', async () => {
    const repos = createInMemoryRepositories();
    const memory = createMemoryService(repos);
    const a = await memory.add({ scope: 'global', kind: 'fact', content: 'Lubi Kraków', importance: 9 });
    await memory.add({ scope: 'global', kind: 'preference', content: 'Krótkie odpowiedzi' });
    expect(a.importance).toBe(5);
    await memory.setPinned(a.id, true);
    expect((await memory.list({ search: 'krakow' })).map((m) => m.id)).toEqual([a.id]);
    expect(await memory.list({ pinnedOnly: true })).toHaveLength(1);
    await expect(memory.add({ scope: 'agent', kind: 'fact', content: 'x' })).rejects.toBeInstanceOf(DomainError);
    await expect(memory.add({ scope: 'global', kind: 'fact', content: '  ' })).rejects.toBeInstanceOf(DomainError);
    await memory.remove(a.id);
    expect(await memory.list()).toHaveLength(1);
  });
});

describe('feedbackService.forceTopics', () => {
  it('creates a plan when none is pending and merges topics otherwise', async () => {
    const repos = createInMemoryRepositories();
    const { agents } = await ensureDefaults(repos);
    const feedback = createFeedbackService(repos);
    const plan = await feedback.forceTopics(agents[1].id, ['Closures', 'closures']);
    expect(plan.forcedTopics).toEqual(['Closures']);
    const merged = await feedback.forceTopics(agents[1].id, ['Event loop']);
    expect(merged.id).toBe(plan.id);
    expect(merged.forcedTopics).toEqual(['Closures', 'Event loop']);
  });
});

describe('answer completion convention', () => {
  it.each([
    ['Hoisting przenosi deklaracje. koniec odpowiedzi', 'explicit'],
    ['It works like that. Done.', 'explicit'],
    ['Closure to funkcja z dostępem do scope.', 'likely'],
    ['Najpierw microtaski, a potem…', 'incomplete'],
    ['React porównuje drzewa i', 'incomplete'],
    ['', 'incomplete'],
  ])('%s → %s', (text, expected) => {
    expect(detectAnswerCompletion(text)).toBe(expected);
  });

  it('strips the end marker', () => {
    expect(stripAnswerEndMarker('To wszystko. Koniec odpowiedzi.')).toBe('To wszystko');
    expect(stripAnswerEndMarker('That is it - done')).toBe('That is it');
  });
});
