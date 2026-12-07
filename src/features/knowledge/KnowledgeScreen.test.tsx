import { fireEvent, screen } from '@testing-library/react-native';

import { createInMemoryRepositories } from '@/domain/testing';
import { createTestServices, renderWithServices } from '@/features/settings/testing/renderWithServices';

import { KnowledgeScreen } from './KnowledgeScreen';
import { TopicDetailScreen } from './TopicDetailScreen';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (...a: unknown[]) => mockPush(...a), canGoBack: () => true, back: jest.fn(), replace: jest.fn() },
  Stack: { Screen: () => null },
}));

beforeEach(() => mockPush.mockClear());

describe('KnowledgeScreen', () => {
  it('shows due topics and an expandable tree that opens a topic', async () => {
    const repos = createInMemoryRepositories();
    const leaf = await repos.knowledge.upsertPath(['Frontend', 'React']);
    await repos.knowledge.updateTopic(leaf.id, { mastery: 20, nextReviewAt: '2000-01-01T00:00:00.000Z' });
    const { services } = createTestServices({ repos });
    await renderWithServices(<KnowledgeScreen />, services);

    expect(await screen.findByText('Do powtórki')).toBeOnTheScreen();
    expect(screen.getByText('Frontend › React')).toBeOnTheScreen();
    expect(screen.queryByTestId(`topic-row-${leaf.id}`)).toBeNull();

    const root = (await repos.knowledge.listTopics())[0]!;
    await fireEvent.press(screen.getByRole('button', { name: 'Rozwiń Frontend' }));
    expect(await screen.findByTestId(`topic-row-${leaf.id}`)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId(`topic-open-${root.id}`));
    expect(mockPush).toHaveBeenCalledWith('/knowledge/' + root.id);
  });
});

describe('TopicDetailScreen', () => {
  it('saves a manual rating and validates the score', async () => {
    const repos = createInMemoryRepositories();
    const leaf = await repos.knowledge.upsertPath(['React']);
    const { services } = createTestServices({ repos });
    await renderWithServices(<TopicDetailScreen topicId={leaf.id} />, services);
    expect((await screen.findAllByText('React')).length).toBeGreaterThan(0);

    await fireEvent.changeText(screen.getByTestId('topic-score'), '150');
    await fireEvent.press(screen.getByTestId('topic-rate'));
    expect(await screen.findByText('Podaj liczbę całkowitą od 0 do 100.')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByTestId('topic-score'), '75');
    await fireEvent.press(screen.getByTestId('topic-rate'));
    await screen.findByText(/75% · Ty/);
    expect((await repos.knowledge.getTopic(leaf.id))?.mastery).toBe(75);
  });
});
