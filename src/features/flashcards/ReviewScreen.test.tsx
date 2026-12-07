import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { createFlashcardService } from '@/domain';

import { createTestServices, createTestWrapper } from '../conversation/testing/testServices';
import { localDay } from './helpers';
import { ReviewScreen } from './ReviewScreen';

jest.mock('expo-router', () => ({ router: { canGoBack: () => false, replace: jest.fn() } }));

it('reveals, rates and undoes a card, then ends the session and logs study time once', async () => {
  const { repos, services } = createTestServices();
  const flashcards = createFlashcardService(repos);
  const deck = await flashcards.createDeck('Polski', null);
  const card = await flashcards.create({ deckId: deck.id, type: 'basic', front: 'Kot', back: 'Cat' });

  const view = await render(<ReviewScreen deckId={deck.id} />, { wrapper: createTestWrapper(services) });
  expect(await screen.findByText('Kot')).toBeOnTheScreen();
  expect(screen.queryByText('Cat')).toBeNull();

  await fireEvent.press(screen.getByTestId('review-reveal'));
  expect(screen.getByText('Cat')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('rate-good'));
  expect(await screen.findByTestId('review-result')).toBeOnTheScreen();
  expect(await repos.reviews.listLogs({ flashcardId: card.id })).toHaveLength(1);

  await fireEvent.press(screen.getByRole('button', { name: 'Cofnij ostatnią ocenę' }));
  expect(await screen.findByText('Kot')).toBeOnTheScreen();
  expect(screen.queryByText('Cat')).toBeNull();
  expect(await repos.reviews.listLogs({ flashcardId: card.id })).toHaveLength(0);

  await fireEvent.press(screen.getByTestId('review-reveal'));
  await fireEvent.press(screen.getByTestId('rate-easy'));
  expect(await screen.findByTestId('review-result')).toBeOnTheScreen();
  await view.unmount();
  const day = localDay(new Date());
  await waitFor(async () => expect(await repos.activity.listBetween(day, day)).toEqual([expect.objectContaining({ type: 'review' })]));
});

it('shows the summary when ending early without grading the visible card', async () => {
  const { repos, services } = createTestServices();
  const flashcards = createFlashcardService(repos);
  const deck = await flashcards.createDeck('Polski', null);
  const card = await flashcards.create({ deckId: deck.id, type: 'basic', front: 'Pies', back: 'Dog' });

  await render(<ReviewScreen deckId={deck.id} />, { wrapper: createTestWrapper(services) });
  await fireEvent.press(await screen.findByTestId('review-finish'));
  expect(await screen.findByTestId('review-result')).toBeOnTheScreen();
  expect(screen.queryByText('Pies')).toBeNull();
  expect(await repos.reviews.listLogs({ flashcardId: card.id })).toHaveLength(0);
});
