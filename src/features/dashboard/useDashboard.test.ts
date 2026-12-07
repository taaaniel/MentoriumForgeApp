import { createInMemoryRepositories } from '@/domain/testing';
import { ensureDefaults, toLocalDay } from '@/domain';

import { loadDashboard } from './useDashboard';

describe('loadDashboard', () => {
  const now = new Date(2026, 0, 14, 9, 0);
  const today = toLocalDay(now);

  it('shows empty data for a fresh install (no fake numbers)', async () => {
    const repos = createInMemoryRepositories();
    await ensureDefaults(repos);
    const data = await loadDashboard({ repos }, now);
    expect(data.name).toBe('');
    expect(data.streakDays).toBe(0);
    expect(data.minutesToday).toBe(0);
    expect(data.plan).toHaveLength(2); // two active default habits; flashcards habit inactive
    expect(data.planDone).toBe(0);
    expect(data.recent).toEqual([]);
    expect(data.recommendations).toEqual([]);
    expect(data.goals).toEqual([]);
  });

  it('marks the English habit done after an English conversation today', async () => {
    const repos = createInMemoryRepositories();
    const { agents } = await ensureDefaults(repos);
    const english = agents.find((a) => a.templateId === 'english-coach');
    if (!english) throw new Error('seed missing');
    await repos.profile.upsert({
      displayName: 'Tomek',
      locale: 'pl',
      themePreference: 'system',
      learningGoals: [],
      onboardingCompletedAt: now.toISOString(),
    });
    const conv = await repos.conversations.create({
      agentId: english.id,
      mode: 'text',
      status: 'ended',
      title: 'Small talk',
      startedAt: now.toISOString(),
      endedAt: now.toISOString(),
      durationSec: 720,
      userComment: null,
      lessonPlanId: null,
    });
    await repos.activity.log({ type: 'conversation', refId: conv.id, minutes: 12, day: today });
    const data = await loadDashboard({ repos }, now);
    expect(data.name).toBe('Tomek');
    expect(data.planDone).toBe(1);
    expect(data.planPercent).toBe(50);
    expect(data.minutesToday).toBe(12);
    expect(data.streakDays).toBe(1);
    expect(data.recent[0]?.agentName).toBe(english.name);
  });
});
