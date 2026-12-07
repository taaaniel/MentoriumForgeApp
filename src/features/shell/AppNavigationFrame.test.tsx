import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen, testRouter } from 'expo-router/testing-library';

import LearningLayout from '../../app/(tabs)/(learning)/_layout';
import TabsLayout from '../../app/(tabs)/_layout';
import { createTestServices, createTestWrapper } from '../conversation/testing/testServices';
import { AppNavigationFrame } from './AppNavigationFrame';

function RootLayout() {
  return (
    <AppNavigationFrame>
      <Stack screenOptions={{ headerShown: false }} />
    </AppNavigationFrame>
  );
}

it('provides one navigation bar on detail screens, with direct access to the primary tabs', async () => {
  const { services } = createTestServices();
  const app = await renderRouter({
    _layout: RootLayout,
    '(tabs)/_layout': TabsLayout,
    '(tabs)/index': () => null,
    '(tabs)/agents': () => null,
    '(tabs)/more': () => null,
    '(tabs)/(learning)/_layout': LearningLayout,
    '(tabs)/(learning)/learn': () => null,
    'context/[agentId]': () => null,
    'settings/profile': () => null,
    'onboarding/index': () => null,
  }, { initialUrl: '/context/agent', wrapper: createTestWrapper(services) });

  expect(await screen.findAllByRole('tab', { name: 'Start' })).toHaveLength(1);
  await fireEvent.press(screen.getByRole('tab', { name: 'Start' }));
  expect(app.getPathname()).toBe('/');
  expect(screen.getAllByRole('tab', { name: 'Start' })).toHaveLength(1);

  await testRouter.push('/settings/profile');
  await fireEvent.press(await screen.findByRole('tab', { name: 'Nauka' }));
  expect(app.getPathname()).toBe('/learn');
  expect(screen.getAllByRole('tab', { name: 'Nauka' })).toHaveLength(1);

  await testRouter.push('/onboarding');
  expect(screen.queryByRole('tab', { name: 'Start' })).toBeNull();
});
