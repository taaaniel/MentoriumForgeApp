import { fireEvent, renderRouter, screen, testRouter } from 'expo-router/testing-library';

import LearningLayout, { unstable_settings } from '../../app/(tabs)/(learning)/_layout';
import FlashcardEditRoute from '../../app/(tabs)/(learning)/flashcards/edit';
import FlashcardsRoute from '../../app/(tabs)/(learning)/flashcards';
import LearnRoute from '../../app/(tabs)/(learning)/learn';
import TabsLayout from '../../app/(tabs)/_layout';
import { createTestServices, createTestWrapper } from '../conversation/testing/testServices';

it('keeps Start visible on Fiszki and gives direct links a route back to Nauka', async () => {
  const { services } = createTestServices();
  const app = await renderRouter({
    '(tabs)/_layout': TabsLayout,
    '(tabs)/index': () => null,
    '(tabs)/agents': () => null,
    '(tabs)/more': () => null,
    '(tabs)/(learning)/_layout': { default: LearningLayout, unstable_settings },
    '(tabs)/(learning)/learn': LearnRoute,
    '(tabs)/(learning)/flashcards/index': FlashcardsRoute,
    '(tabs)/(learning)/flashcards/edit': FlashcardEditRoute,
  }, { initialUrl: '/flashcards', wrapper: createTestWrapper(services) });

  expect(await screen.findByRole('tab', { name: 'Start' })).toBeOnTheScreen();
  expect(screen.getByRole('tab', { name: 'Nauka', selected: true })).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Wstecz' }));
  expect(app.getPathname()).toBe('/learn');

  await testRouter.push('/flashcards');
  await fireEvent.press(await screen.findByTestId('flashcards-add'));
  expect(app.getPathname()).toBe('/flashcards/edit');
  expect(screen.getByRole('tab', { name: 'Start' })).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Wstecz' }));
  expect(app.getPathname()).toBe('/flashcards');

  await fireEvent.press(screen.getByRole('tab', { name: 'Start' }));
  expect(app.getPathname()).toBe('/');
});
