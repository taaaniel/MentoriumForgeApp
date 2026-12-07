import { fireEvent, screen } from '@testing-library/react-native';

import { toLocalDay } from '@/domain';
import { createInMemoryRepositories } from '@/domain/testing';
import { createTestServices, renderWithServices } from '@/features/settings/testing/renderWithServices';

import { CalendarScreen } from './CalendarScreen';
import { GoalsScreen } from './GoalsScreen';
import { HabitsScreen } from './HabitsScreen';
import { StatsScreen } from './StatsScreen';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (...a: unknown[]) => mockPush(...a), canGoBack: () => false, replace: jest.fn() },
  Stack: { Screen: () => null },
}));
jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
  AndroidImportance: { DEFAULT: 3 },
  getPermissionsAsync: jest.fn().mockResolvedValue({ granted: true, canAskAgain: true }),
  requestPermissionsAsync: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn().mockResolvedValue([]),
  cancelScheduledNotificationAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn().mockResolvedValue('id'),
  setNotificationChannelAsync: jest.fn(),
}));

beforeEach(() => mockPush.mockClear());

describe('GoalsScreen', () => {
  it('accepts an AI-proposed goal', async () => {
    const repos = createInMemoryRepositories();
    const goal = await repos.goals.create({
      title: 'Poziom C1',
      description: '',
      horizon: 'long',
      status: 'proposed',
      source: 'ai',
      agentId: null,
      dueDate: null,
    });
    const { services } = createTestServices({ repos });
    await renderWithServices(<GoalsScreen />, services);
    expect(await screen.findByText('Poziom C1')).toBeOnTheScreen();
    expect(screen.getByText('Do akceptacji')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Zaakceptuj' }));
    await screen.findByText('Aktywne cele');
    expect((await repos.goals.list()).find((g) => g.id === goal.id)?.status).toBe('active');
  });
});

describe('HabitsScreen', () => {
  it('marks a habit done today and shows the streak', async () => {
    const repos = createInMemoryRepositories();
    await repos.habits.create({ title: 'Fiszki', agentId: null, kind: 'flashcards', targetMinutes: 10, isActive: true, reminderTime: '18:00' });
    const { services } = createTestServices({ repos });
    await renderWithServices(<HabitsScreen />, services);
    expect(await screen.findByText('Fiszki')).toBeOnTheScreen();
    expect(screen.getByText('Brak serii')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Oznacz jako zrobione' }));
    expect(await screen.findByText('Seria: 1 dzień')).toBeOnTheScreen();
    const today = toLocalDay(new Date());
    expect(await repos.activity.listBetween(today, today)).toHaveLength(1);
  });
});

describe('CalendarScreen', () => {
  it('marks active days and lists the selected day', async () => {
    const repos = createInMemoryRepositories();
    const habit = await repos.habits.create({ title: 'Rozmowa', agentId: null, kind: 'flashcards', targetMinutes: 15, isActive: true, reminderTime: null });
    const today = toLocalDay(new Date());
    await repos.activity.log({ type: 'habit', refId: habit.id, minutes: 15, day: today });
    const { services } = createTestServices({ repos });
    await renderWithServices(<CalendarScreen />, services);
    expect(await screen.findByTestId(`calendar-marker-${today}`)).toBeOnTheScreen();
    expect(await screen.findByText('Rozmowa')).toBeOnTheScreen();
    expect(screen.getByText('15 min')).toBeOnTheScreen();
  });

  it('shows the empty state with a scheduling shortcut', async () => {
    const { services } = createTestServices({ repos: createInMemoryRepositories() });
    await renderWithServices(<CalendarScreen />, services);
    await fireEvent.press(await screen.findByRole('button', { name: 'Dodaj nawyk z przypomnieniem' }));
    expect(mockPush).toHaveBeenCalledWith('/habits/edit');
  });
});

describe('StatsScreen', () => {
  it('shows an empty state and zeroed bars without data', async () => {
    const { services } = createTestServices({ repos: createInMemoryRepositories() });
    await renderWithServices(<StatsScreen />, services);
    expect(await screen.findByText('Brak danych o nauce')).toBeOnTheScreen();
    expect(screen.getByText('Razem: 0 min')).toBeOnTheScreen();
  });
});
