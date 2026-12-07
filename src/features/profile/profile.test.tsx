import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { createTestServices, renderWithServices } from '../settings/testing/renderWithServices';
import { ProfileScreen } from './ProfileScreen';
import { toggleGoal, validateDisplayName } from './useProfileSettings';

describe('profile helpers', () => {
  it('toggles goals case-insensitively and validates names', () => {
    expect(toggleGoal(['Angielski'], 'angielski')).toEqual([]);
    expect(toggleGoal(['A'], ' B ')).toEqual(['A', 'B']);
    expect(validateDisplayName('  ')).toBe('Podaj imię lub pseudonim.');
    expect(validateDisplayName('Ola')).toBeNull();
  });
});

describe('ProfileScreen', () => {
  it('stores theme, locale, name and goals in the profile', async () => {
    const { services, repos } = createTestServices();
    await repos.profile.upsert({
      displayName: 'Tomek',
      locale: 'pl',
      themePreference: 'system',
      learningGoals: [],
      onboardingCompletedAt: null,
    });
    await renderWithServices(<ProfileScreen />, services);
    await fireEvent.press(await screen.findByTestId('profile-theme-dark'));
    await waitFor(async () => expect((await repos.profile.get())?.themePreference).toBe('dark'));
    await fireEvent.press(screen.getByTestId('profile-locale-en'));
    await waitFor(async () => expect((await repos.profile.get())?.locale).toBe('en'));
    await fireEvent.changeText(screen.getByTestId('profile-name'), 'Ola');
    await fireEvent.press(screen.getByTestId('profile-save-name'));
    await waitFor(async () => expect((await repos.profile.get())?.displayName).toBe('Ola'));
    await fireEvent.press(screen.getByTestId('profile-goal-Angielski'));
    await waitFor(async () => expect((await repos.profile.get())?.learningGoals).toEqual(['Angielski']));
    await fireEvent.changeText(screen.getByTestId('profile-goal-input'), 'Rust');
    await fireEvent.press(screen.getByTestId('profile-add-goal'));
    await waitFor(async () => expect((await repos.profile.get())?.learningGoals).toEqual(['Angielski', 'Rust']));
    expect(screen.getByTestId('profile-theme-dark')).toBeOnTheScreen();
  });

  it('creates the profile when none exists', async () => {
    const { services, repos } = createTestServices();
    await renderWithServices(<ProfileScreen />, services);
    await fireEvent.press(await screen.findByTestId('profile-theme-light'));
    await waitFor(async () => expect((await repos.profile.get())?.themePreference).toBe('light'));
  });
});
