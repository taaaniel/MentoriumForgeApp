import { fireEvent, screen } from '@testing-library/react-native';

import { createInMemoryRepositories } from '@/domain/testing';

import { MoreScreen } from './MoreScreen';
import { plural } from './strings';
import { createTestServices, renderWithServices } from './testing/renderWithServices';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (...a: unknown[]) => mockPush(...a) } }));
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { version: '1.0.0' } } }));

describe('MoreScreen', () => {
  it('summarises settings and navigates', async () => {
    const repos = createInMemoryRepositories();
    await repos.profile.upsert({ displayName: 'Tomek', locale: 'pl', themePreference: 'system', learningGoals: [], onboardingCompletedAt: null });
    await repos.providers.create({ kind: 'openai', name: 'OpenAI', baseUrl: 'https://api.openai.com/v1', defaultModel: 'm', params: {}, isDefault: true });
    const { services } = createTestServices({ repos });
    await renderWithServices(<MoreScreen />, services);
    expect(await screen.findByText('1 dostawca · domyślny: OpenAI')).toBeOnTheScreen();
    expect(screen.getByText('Tomek')).toBeOnTheScreen();
    expect(screen.getByText('Wersja 1.0.0 · dane tylko na tym urządzeniu')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('more-memory'));
    await fireEvent.press(screen.getByTestId('more-backup'));
    expect(mockPush.mock.calls).toEqual([['/settings/memory'], ['/settings/backup']]);
  });

  it('uses Polish plurals', () => {
    expect([1, 2, 5, 12, 22].map((n) => plural(n, 'a', 'b', 'c'))).toEqual(['a', 'b', 'c', 'c', 'b']);
  });
});
