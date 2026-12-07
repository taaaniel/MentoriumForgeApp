import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { createInMemoryRepositories } from '@/domain/testing';

import { createTestServices, renderWithServices } from '../settings/testing/renderWithServices';
import { MemoryScreen } from './MemoryScreen';

async function seed() {
  const repos = createInMemoryRepositories();
  const base = {
    agentId: null,
    conversationId: null,
    importance: 3,
    pinned: false,
    locked: false,
    occurrences: 1,
  } as const;
  const active = await repos.memory.create({
    ...base,
    scope: 'global',
    kind: 'preference',
    content: 'Woli krótkie odpowiedzi',
    status: 'active',
    source: 'user',
  });
  const proposed = await repos.memory.create({
    ...base,
    scope: 'global',
    kind: 'mistake',
    content: 'Myli since i for',
    status: 'proposed',
    source: 'ai',
  });
  return { repos, active, proposed };
}

describe('MemoryScreen', () => {
  it('shows proposals in "Do zatwierdzenia" and approves via the memory service', async () => {
    const { repos, proposed } = await seed();
    const { services } = createTestServices({ repos });
    await renderWithServices(<MemoryScreen />, services);
    const pending = await screen.findByTestId('memory-pending');
    expect(within(pending).getByText('Myli since i for')).toBeOnTheScreen();
    await fireEvent.press(within(pending).getByRole('button', { name: 'Zatwierdź: Myli since i for' }));
    await waitFor(async () => expect((await repos.memory.get(proposed.id))?.status).toBe('active'));
    await waitFor(() => expect(screen.queryByTestId('memory-pending')).not.toBeOnTheScreen());
  });

  it('rejects a proposal', async () => {
    const { repos, proposed } = await seed();
    const { services } = createTestServices({ repos });
    await renderWithServices(<MemoryScreen />, services);
    await fireEvent.press(await screen.findByRole('button', { name: 'Odrzuć: Myli since i for' }));
    await waitFor(async () => expect((await repos.memory.get(proposed.id))?.status).toBe('rejected'));
  });

  it('pins, locks, edits inline and deletes after confirmation', async () => {
    const { repos, active } = await seed();
    const { services } = createTestServices({ repos });
    await renderWithServices(<MemoryScreen />, services);
    await fireEvent.press(await screen.findByRole('button', { name: 'Przypnij: Woli krótkie odpowiedzi' }));
    await waitFor(async () => expect((await repos.memory.get(active.id))?.pinned).toBe(true));
    await fireEvent.press(await screen.findByRole('button', { name: 'Zablokuj: Woli krótkie odpowiedzi' }));
    await waitFor(async () => expect((await repos.memory.get(active.id))?.locked).toBe(true));

    await fireEvent.press(screen.getByRole('button', { name: 'Edytuj: Woli krótkie odpowiedzi' }));
    await fireEvent.changeText(screen.getByTestId(`memory-${active.id}-content`), 'Woli bardzo krótkie odpowiedzi');
    await fireEvent.press(screen.getByTestId(`memory-${active.id}-save`));
    await waitFor(async () => expect((await repos.memory.get(active.id))?.content).toBe('Woli bardzo krótkie odpowiedzi'));

    const alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
      buttons?.find((b) => b.style === 'destructive')?.onPress?.();
    });
    await fireEvent.press(await screen.findByRole('button', { name: 'Usuń: Woli bardzo krótkie odpowiedzi' }));
    await waitFor(async () => expect(await repos.memory.get(active.id)).toBeNull());
    alert.mockRestore();
  });

  it('filters by search and kind, and adds a new memory', async () => {
    const { repos } = await seed();
    const { services } = createTestServices({ repos });
    await renderWithServices(<MemoryScreen />, services);
    expect(await screen.findByText('Woli krótkie odpowiedzi')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('memory-kind-fact'));
    await waitFor(() => expect(screen.queryByText('Woli krótkie odpowiedzi')).not.toBeOnTheScreen());
    expect(screen.getByText('Brak wspomnień')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('memory-open-add'));
    await fireEvent.changeText(screen.getByTestId('memory-new-content'), 'Uczy się do egzaminu w czerwcu');
    await fireEvent.press(screen.getByTestId('memory-new-submit'));
    expect(await screen.findByText('Uczy się do egzaminu w czerwcu')).toBeOnTheScreen();
    const created = (await repos.memory.list()).find((m) => m.content === 'Uczy się do egzaminu w czerwcu');
    expect(created).toMatchObject({ kind: 'fact', scope: 'global', status: 'active', source: 'user' });

    await fireEvent.changeText(screen.getByTestId('memory-search'), 'nic-takiego');
    await waitFor(() => expect(screen.queryByText('Uczy się do egzaminu w czerwcu')).not.toBeOnTheScreen());
  });
});
