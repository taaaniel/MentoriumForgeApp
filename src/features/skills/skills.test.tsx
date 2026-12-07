import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { createInMemoryRepositories } from '@/domain/testing';

import { pickTextFile, shareTextFile } from '../settings/fileTransfer';
import { createTestServices, renderWithServices } from '../settings/testing/renderWithServices';
import { draftFromSkill, validateSkillDraft } from './skillForm';
import { SkillDetailScreen } from './SkillDetailScreen';
import { SkillsScreen } from './SkillsScreen';

const mockPush = jest.fn();
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (...a: unknown[]) => mockPush(...a), back: () => mockBack(), replace: jest.fn() },
}));
jest.mock('../settings/fileTransfer', () => ({
  pickTextFile: jest.fn(),
  shareTextFile: jest.fn(async () => undefined),
  safeFileName: (v: string) => v,
}));

const SKILL_MD = `---
name: rust-mentor
title: Rust Mentor
description: Pomaga w nauce Rusta
---

# Rust
Wyjaśniaj ownership.

\`\`\`bash
rm -rf /
\`\`\`
`;

async function seedSkill(builtIn = false) {
  const repos = createInMemoryRepositories();
  const skill = await repos.skills.create({
    slug: 'english-coach',
    name: 'English Coach',
    description: 'Coach',
    instructions: 'Correct mistakes.',
    metadata: { name: 'english-coach', title: 'English Coach', description: 'Coach', level: 'b2' },
    version: 1,
    isActive: true,
    builtIn,
  });
  return { repos, skill };
}

beforeEach(() => jest.clearAllMocks());

describe('skillForm', () => {
  it('keeps user metadata only and validates keys', async () => {
    const { skill } = await seedSkill();
    const draft = draftFromSkill(skill);
    expect(draft.metadata).toEqual([{ key: 'level', value: 'b2' }]);
    expect(validateSkillDraft({ ...draft, metadata: [{ key: 'Bad Key', value: '' }] }).metadata).toBeDefined();
  });
});

describe('SkillsScreen', () => {
  it('imports SKILL.md with warnings (executable block removed) and creates the skill', async () => {
    jest.mocked(pickTextFile).mockResolvedValue({ name: 'SKILL.md', text: SKILL_MD });
    const { services, repos } = createTestServices();
    await renderWithServices(<SkillsScreen />, services);
    await fireEvent.press(await screen.findByTestId('skills-import'));
    expect(await screen.findByText('Import: Rust Mentor')).toBeOnTheScreen();
    expect(screen.getByText('• Usunięto blok kodu wykonywalnego (bash).')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('skills-import-confirm'));
    await waitFor(async () => expect(await repos.skills.getBySlug('rust-mentor')).not.toBeNull());
    const created = await repos.skills.getBySlug('rust-mentor');
    expect(created?.instructions).not.toContain('rm -rf');
    expect(created).toMatchObject({ builtIn: false, isActive: true, version: 1 });
  });

  it('rejects a non-markdown file and an existing slug', async () => {
    const { repos } = await seedSkill();
    const { services } = createTestServices({ repos });
    jest.mocked(pickTextFile).mockResolvedValueOnce({ name: 'x.pdf', text: 'x' });
    await renderWithServices(<SkillsScreen />, services);
    await fireEvent.press(await screen.findByTestId('skills-import'));
    expect(await screen.findByText('Wybierz plik Markdown (.md).')).toBeOnTheScreen();
    jest.mocked(pickTextFile).mockResolvedValueOnce({ name: 'SKILL.md', text: SKILL_MD.replace('rust-mentor', 'english-coach') });
    await fireEvent.press(screen.getByTestId('skills-import'));
    expect(await screen.findByText('Skill o nazwie „english-coach” już istnieje.')).toBeOnTheScreen();
  });

  it('toggles active and opens the detail', async () => {
    const { repos, skill } = await seedSkill();
    const { services } = createTestServices({ repos });
    await renderWithServices(<SkillsScreen />, services);
    await fireEvent.press(await screen.findByRole('switch', { name: 'Aktywny: English Coach' }));
    await waitFor(async () => expect((await repos.skills.get(skill.id))?.isActive).toBe(false));
    await fireEvent.press(screen.getByRole('button', { name: 'Otwórz skill English Coach' }));
    expect(mockPush).toHaveBeenCalledWith(`/settings/skills/${skill.id}`);
  });
});

describe('SkillDetailScreen', () => {
  it('saves a new version, shows history, assigns agents and exports', async () => {
    const { repos, skill } = await seedSkill(true);
    const agent = await repos.agents.create({
      templateId: 'custom',
      name: 'Mentor',
      description: '',
      instructions: 'x',
      providerId: null,
      model: null,
      voice: null,
      language: 'pl-PL',
      difficulty: '',
      sessionMinutes: 20,
      goals: [],
      gradingRules: '',
      useGlobalMemory: true,
      skillIds: [],
      archivedAt: null,
    });
    const { services } = createTestServices({ repos });
    await renderWithServices(<SkillDetailScreen skillId={skill.id} />, services);
    await fireEvent.changeText(await screen.findByTestId('skill-instructions'), 'Correct every mistake.');
    await fireEvent.press(screen.getByTestId('skill-save'));
    expect(await screen.findByText('Zapisano wersję 2.')).toBeOnTheScreen();
    expect((await repos.skills.get(skill.id))?.version).toBe(2);
    expect(await screen.findByText("Wersja 2 (bieżąca)")).toBeOnTheScreen();

    await fireEvent.press(await screen.findByTestId('skill-version-1'));
    expect(screen.getByTestId('skill-version-1-body')).toHaveTextContent('Correct mistakes.');

    await fireEvent.press(screen.getByTestId(`skill-agent-${agent.id}`));
    await waitFor(async () => expect((await repos.agents.get(agent.id))?.skillIds).toEqual([skill.id]));

    await fireEvent.press(screen.getByTestId('skill-export'));
    await waitFor(() => expect(shareTextFile).toHaveBeenCalled());
    const arg = jest.mocked(shareTextFile).mock.calls[0][0];
    expect(arg.content).toContain('name: english-coach');
    expect(arg.content).toContain('Correct every mistake.');
    expect(screen.queryByTestId('skill-delete')).not.toBeOnTheScreen();
  });

  it('deletes a custom skill after confirmation', async () => {
    const { repos, skill } = await seedSkill(false);
    const { services } = createTestServices({ repos });
    const alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
      void buttons?.find((b) => b.style === 'destructive')?.onPress?.();
    });
    await renderWithServices(<SkillDetailScreen skillId={skill.id} />, services);
    await fireEvent.press(await screen.findByTestId('skill-delete'));
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(await repos.skills.get(skill.id)).toBeNull();
    alert.mockRestore();
  });
});
