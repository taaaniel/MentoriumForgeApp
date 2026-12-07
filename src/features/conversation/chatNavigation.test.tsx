import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { ensureDefaults } from '@/domain';
import { createScriptedLlmProvider } from '@/domain/testing';

import ConversationRoute from '../../app/conversation/[id]';
import StartConversationRoute from '../../app/conversation/start';
import { appRoutes } from './routes';
import { createTestServices, createTestWrapper } from './testing/testServices';

jest.mock('./VoicePanel', () => {
  const { Button } = jest.requireActual('react-native');
  return {
    VoicePanel: ({ onUseText }: { onUseText: () => void }) => <Button title="Tekst" onPress={onUseText} />,
  };
});

it('opens voice from the composer and returns to the screen that launched the session', async () => {
  const llm = createScriptedLlmProvider();
  const { repos, services } = createTestServices(llm);
  const { agents: [agent] } = await ensureDefaults(repos);
  llm.push('Welcome!');
  const app = await renderRouter({
    index: () => null,
    'conversation/[id]': ConversationRoute,
    'conversation/start': StartConversationRoute,
  }, { wrapper: createTestWrapper(services) });

  await act(async () => router.push(appRoutes.startConversation(agent.id)));
  const microphone = await screen.findByTestId('chat-mode-toggle');
  expect(screen.getByTestId('chat-composer')).toBeOnTheScreen();
  await fireEvent.press(microphone);
  expect(screen.queryByTestId('chat-composer')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Tekst' }));
  expect(screen.getByTestId('chat-composer')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Wstecz' }));
  expect(app.getPathname()).toBe('/');
});
